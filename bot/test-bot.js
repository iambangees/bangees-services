/* Bangees lead bot — Node tests for bot/worker.js.
   Worker loaded into a vm with mocked fetch (Telegram calls recorded) and an
   in-memory KV mock. No network, no real token — env secrets are dummies. */
const fs = require("fs");
const vm = require("vm");
const path = require("path");

let src = fs.readFileSync(path.join(__dirname, "worker.js"), "utf8");
if (!src.includes("export default worker;")) { console.error("worker.js export line not found"); process.exit(2); }
src = src.replace("export default worker;", "module.exports = worker;");

const calls = [];
function mockFetch(url, opts) {
  url = String(url);
  if (url.startsWith("https://api.telegram.org/")) {
    const method = url.split("/").pop();
    const payload = opts && opts.body ? JSON.parse(opts.body) : {};
    calls.push({ method: method, payload: payload });
    return Promise.resolve(new Response(JSON.stringify({ ok: true, result: true }),
      { headers: { "Content-Type": "application/json" } }));
  }
  return Promise.reject(new Error("unexpected fetch: " + url));
}

const sandbox = { module: { exports: {} }, console: console, URL: URL, Response: Response, fetch: mockFetch };
sandbox.exports = sandbox.module.exports;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: "worker.js" });
const worker = sandbox.module.exports;
const T = worker._test;

function makeKv() {
  const store = new Map();
  return {
    store: store,
    get: (k) => Promise.resolve(store.has(k) ? store.get(k) : null),
    put: (k, v) => { store.set(k, String(v)); return Promise.resolve(); },
    delete: (k) => { store.delete(k); return Promise.resolve(); },
    list: (opts) => {
      const prefix = (opts && opts.prefix) || "";
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name: name }));
      return Promise.resolve({ keys: keys, list_complete: true });
    }
  };
}

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; } else { fail++; console.log("FAIL: " + name + (extra ? " :: " + extra : "")); }
}
function reset() { calls.length = 0; }
function sentTo(chatId) {
  return calls.filter((c) => c.method === "sendMessage" && String(c.payload.chat_id) === String(chatId))
    .map((c) => c.payload);
}
function lastTo(chatId) { const s = sentTo(chatId); return s.length ? s[s.length - 1] : null; }
function lastPayload(method) {
  const c = calls.filter((x) => x.method === method);
  return c.length ? c[c.length - 1].payload : null;
}
function msg(chatId, text, from) {
  return { update_id: 1, message: { message_id: 1, chat: { id: chatId },
    from: from || { id: 7, username: "prospect", first_name: "Ada" }, text: text } };
}
function cb(chatId, data, from) {
  return { update_id: 2, callback_query: { id: "cb1", data: data,
    from: from || { id: 7, username: "prospect", first_name: "Ada" },
    message: { message_id: 5, chat: { id: chatId } } } };
}
function post(url, update) {
  return new Request(url, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(update) });
}
function freshEnv() {
  return { BOT_TOKEN: "TESTTOKEN", SETUP_KEY: "setup-secret", WEBHOOK_SECRET: "hook-secret", LEADS_KV: makeKv() };
}

(async () => {
  /* --- phone validation helper --- */
  ok("validPhone 0xxxxxxxxxx", T.validPhone("08012345678"));
  ok("validPhone +234…", T.validPhone("+2348012345678"));
  ok("validPhone spaced", T.validPhone("0801 234 5678"));
  ok("validPhone rejects short", !T.validPhone("0801234"));
  ok("validPhone rejects words", !T.validPhone("call me"));

  /* --- /start, /packages, /demos, /faq, fallback --- */
  let env = freshEnv();
  reset();
  await T.handleUpdate(msg(42, "/start"), env);
  let p = lastTo(42);
  ok("/start welcome mentions free demo + no hosting bill",
    !!p && /free one-page demo/.test(p.text) && /no yearly hosting bill/.test(p.text), p && p.text);
  const kb = p && p.reply_markup && p.reply_markup.inline_keyboard;
  const flat = kb ? kb.flat() : [];
  ok("/start has the three main buttons",
    flat.some((b) => b.callback_data === "lead:start") &&
    flat.some((b) => b.callback_data === "menu:packages") &&
    flat.some((b) => b.callback_data === "menu:demos"), JSON.stringify(flat));

  reset();
  await T.handleUpdate(msg(42, "/packages"), env);
  p = lastTo(42);
  ok("/packages has Launch ₦75,000 + Business ₦180,000",
    !!p && p.text.includes("₦75,000") && p.text.includes("₦180,000"), p && p.text);
  ok("/packages has Business Plus ₦300,000 + Care ₦15,000/month + 50% deposit",
    !!p && p.text.includes("₦300,000") && p.text.includes("₦15,000/month") && p.text.includes("50% deposit"), p && p.text);
  ok("/packages buttons into the lead flow",
    !!p && p.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === "lead:start"));

  reset();
  await T.handleUpdate(msg(42, "/demos"), env);
  p = lastTo(42);
  ok("/demos lists all three demo URLs",
    !!p && p.text.includes("bangees-demos/sekem-sky/") &&
    p.text.includes("bangees-demos/oriri/") &&
    p.text.includes("bangees-demos/amala-tohsure/"), p && p.text);

  reset();
  await T.handleUpdate(msg(42, "/faq"), env);
  p = lastTo(42);
  ok("/faq covers deposit + hosting + free demo",
    !!p && /50% deposit/.test(p.text) && /hosting/i.test(p.text) && /free demo/i.test(p.text), p && p.text);

  reset();
  await T.handleUpdate(msg(42, "hello o"), env);
  p = lastTo(42);
  ok("unknown text → friendly fallback with main buttons",
    !!p && !!p.reply_markup && p.reply_markup.inline_keyboard.flat()
      .some((b) => b.callback_data === "lead:start"), p && p.text);

  reset();
  await T.handleUpdate(msg(42, "/help"), env);
  p = lastTo(42);
  ok("/help lists commands", !!p && p.text.includes("/demo") && p.text.includes("/packages"), p && p.text);

  /* --- owner claim --- */
  env = freshEnv();
  reset();
  await T.handleUpdate(msg(999, "/claim wrong-key"), env);
  p = lastTo(999);
  ok("/claim wrong key refused", !!p && /doesn't match/.test(p.text), p && p.text);
  ok("/claim wrong key stores no owner", !env.LEADS_KV.store.has("owner_chat_id"));

  reset();
  await T.handleUpdate(msg(999, "/claim setup-secret"), env);
  p = lastTo(999);
  ok("/claim right key sets owner", env.LEADS_KV.store.get("owner_chat_id") === "999");
  ok("/claim confirms to owner", !!p && /You're the owner/.test(p.text), p && p.text);

  /* --- full lead flow walkthrough --- */
  reset();
  await T.handleUpdate(cb(42, "lead:start"), env);
  p = lastTo(42);
  ok("flow Q1 asks business name", !!p && /business name/.test(p.text), p && p.text);
  ok("callback answered", !!lastPayload("answerCallbackQuery"));

  await T.handleUpdate(msg(42, "Mama Put Kitchen"), env);
  p = lastTo(42);
  ok("flow Q2 asks what they do", !!p && /what does Mama Put Kitchen do/.test(p.text), p && p.text);

  await T.handleUpdate(msg(42, "Restaurant"), env);
  p = lastTo(42);
  ok("flow Q3 asks location", !!p && /where are you located/.test(p.text), p && p.text);

  await T.handleUpdate(msg(42, "Yaba, Lagos"), env);
  p = lastTo(42);
  ok("flow Q4 website buttons", !!p && p.reply_markup.inline_keyboard.flat()
    .some((b) => b.callback_data === "site:social"), JSON.stringify(p && p.reply_markup));

  await T.handleUpdate(cb(42, "site:social"), env);
  p = lastTo(42);
  ok("flow Q5 need buttons", !!p && /what do you need/.test(p.text), p && p.text);

  await T.handleUpdate(cb(42, "need:menu"), env);
  p = lastTo(42);
  ok("flow Q6 budget buttons", !!p && /budget/.test(p.text), p && p.text);

  await T.handleUpdate(cb(42, "budget:mid"), env);
  p = lastTo(42);
  ok("flow Q7 asks WhatsApp number", !!p && /WhatsApp number/.test(p.text), p && p.text);

  /* invalid phone re-asked, session kept */
  await T.handleUpdate(msg(42, "12345"), env);
  p = lastTo(42);
  ok("invalid phone re-asked politely", !!p && /doesn't look complete/.test(p.text), p && p.text);

  await T.handleUpdate(msg(42, "0801 234 5678"), env);
  p = lastTo(42);
  ok("summary shows all answers",
    !!p && p.text.includes("Mama Put Kitchen") && p.text.includes("Restaurant") &&
    p.text.includes("Yaba, Lagos") && p.text.includes("Only Instagram/socials") &&
    p.text.includes("Menu / catalogue with prices") &&
    p.text.includes("₦75,000 – ₦180,000") && p.text.includes("08012345678"), p && p.text);
  ok("summary has Confirm + Start over buttons",
    !!p && p.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === "lead:confirm") &&
    p.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === "lead:restart"));

  reset();
  await T.handleUpdate(cb(42, "lead:confirm"), env);
  const leadKeys = [...env.LEADS_KV.store.keys()].filter((k) => k.startsWith("lead:"));
  ok("lead saved in KV under lead:<ts>:<chatid>",
    leadKeys.length === 1 && leadKeys[0].endsWith(":42"), leadKeys.join(","));
  const lead = leadKeys.length ? JSON.parse(env.LEADS_KV.store.get(leadKeys[0])) : null;
  ok("saved lead carries every field",
    !!lead && lead.data.business === "Mama Put Kitchen" && lead.data.what === "Restaurant" &&
    lead.data.location === "Yaba, Lagos" && lead.data.website === "Only Instagram/socials" &&
    lead.data.need === "Menu / catalogue with prices" &&
    lead.data.budget === "₦75,000 – ₦180,000" && lead.data.phone === "08012345678" &&
    lead.from.username === "prospect" && !!lead.created_at, JSON.stringify(lead));
  ok("session cleared after confirm", !env.LEADS_KV.store.has("session:42"));

  const ownerMsg = lastTo(999);
  ok("owner notified with full lead summary",
    !!ownerMsg && /New Bangees lead/.test(ownerMsg.text) &&
    ownerMsg.text.includes("Mama Put Kitchen") && ownerMsg.text.includes("@prospect") &&
    ownerMsg.text.includes("08012345678"), ownerMsg && ownerMsg.text);

  p = lastTo(42);
  ok("prospect thanked, 24h promise, chat + packages buttons",
    !!p && /within 24 hours/.test(p.text) &&
    p.reply_markup.inline_keyboard.flat().some((b) => b.url === "https://t.me/iambangees") &&
    p.reply_markup.inline_keyboard.flat().some((b) => b.url === "https://iambangees.github.io/bangees-services/"),
    p && p.text);

  /* --- /leads owner-only --- */
  reset();
  await T.handleUpdate(msg(42, "/leads"), env);
  p = lastTo(42);
  ok("/leads refused for non-owner", !!p && /for Abubakar only/.test(p.text), p && p.text);

  reset();
  await T.handleUpdate(msg(999, "/leads"), env);
  p = lastTo(999);
  ok("/leads lists saved lead for owner",
    !!p && p.text.includes("Mama Put Kitchen") && /Last 1 lead/.test(p.text), p && p.text);

  /* --- skip phone + /cancel mid-flow --- */
  env = freshEnv();
  await T.handleUpdate(msg(55, "/demo"), env);
  await T.handleUpdate(msg(55, "Glow Salon"), env);
  await T.handleUpdate(msg(55, "Salon"), env);
  await T.handleUpdate(msg(55, "Abuja"), env);
  await T.handleUpdate(cb(55, "site:no"), env);
  await T.handleUpdate(cb(55, "need:one"), env);
  await T.handleUpdate(cb(55, "budget:exploring"), env);
  reset();
  await T.handleUpdate(cb(55, "phone:skip"), env);
  p = lastTo(55);
  ok("skip phone reaches summary, marked skipped",
    !!p && /look right/.test(p.text) && /skipped/.test(p.text), p && p.text);

  reset();
  await T.handleUpdate(msg(55, "/cancel"), env);
  p = lastTo(55);
  ok("/cancel resets with main buttons",
    !!p && /cancelled/.test(p.text) && !env.LEADS_KV.store.has("session:55"), p && p.text);
  reset();
  await T.handleUpdate(msg(55, "Glow Salon"), env);
  p = lastTo(55);
  ok("after /cancel, plain text is fallback not flow",
    !!p && /What would you like/.test(p.text), p && p.text);

  /* --- webhook routing + setup --- */
  env = freshEnv();
  reset();
  let res = await worker.fetch(post("https://bot.example/webhook/wrong-secret", msg(42, "/start")), env);
  ok("wrong webhook secret → 404", res.status === 404, "status " + res.status);
  ok("wrong webhook secret → nothing sent", lastPayload("sendMessage") === null);

  reset();
  res = await worker.fetch(post("https://bot.example/webhook/hook-secret", msg(42, "/start")), env);
  ok("correct webhook secret → 200 + handled", res.status === 200 && !!lastTo(42));

  reset();
  res = await worker.fetch(new Request("https://bot.example/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json",
      "X-Telegram-Bot-Api-Secret-Token": "hook-secret" },
    body: JSON.stringify(msg(42, "/start"))
  }), env);
  ok("webhook secret_token header → 200 + handled", res.status === 200 && !!lastTo(42));

  reset();
  res = await worker.fetch(post("https://bot.example/webhook", msg(42, "/start")), env);
  ok("webhook without secret header → 404, nothing sent",
    res.status === 404 && lastPayload("sendMessage") === null);

  reset();
  res = await worker.fetch(new Request("https://bot.example/setup?key=nope"), env);
  ok("/setup wrong key → 403, no setWebhook", res.status === 403 && lastPayload("setWebhook") === null);

  reset();
  res = await worker.fetch(new Request("https://bot.example/setup?key=setup-secret"), env);
  const setupBody = await res.text();
  ok("/setup right key → 200 + confirmation", res.status === 200 && /setup complete/.test(setupBody), setupBody);
  const wh = lastPayload("setWebhook");
  ok("/setup registers webhook with secret_token + callback_query",
    !!wh && wh.url === "https://bot.example/webhook" &&
    wh.secret_token === "hook-secret" &&
    wh.allowed_updates.includes("callback_query"), JSON.stringify(wh));
  const cmds = lastPayload("setMyCommands");
  ok("/setup registers commands incl. demo",
    !!cmds && cmds.commands.some((c) => c.command === "demo") &&
    cmds.commands.some((c) => c.command === "packages"));

  res = await worker.fetch(new Request("https://bot.example/"), env);
  ok("GET / → running line naming the bot",
    res.status === 200 && /@BangeesWebsitesBot\) is running/.test(await res.text()));

  /* --- KV-absent degradation --- */
  const noKv = { BOT_TOKEN: "TESTTOKEN", SETUP_KEY: "setup-secret", WEBHOOK_SECRET: "hook-secret" };
  reset();
  await T.handleUpdate(msg(42, "/start"), noKv);
  p = lastTo(42);
  ok("no KV: /start still works", !!p && /Welcome to Bangees/.test(p.text), p && p.text);

  reset();
  await T.handleUpdate(msg(42, "/packages"), noKv);
  p = lastTo(42);
  ok("no KV: /packages still works", !!p && p.text.includes("₦180,000"), p && p.text);

  reset();
  await T.handleUpdate(cb(42, "lead:start"), noKv);
  p = lastTo(42);
  ok("no KV: lead flow redirects to @iambangees, no crash",
    !!p && p.text.includes("https://t.me/iambangees"), p && p.text);

  reset();
  await T.handleUpdate(msg(42, "hello"), noKv);
  p = lastTo(42);
  ok("no KV: plain text fallback, no crash", !!p && /What would you like/.test(p.text), p && p.text);

  console.log("\n" + pass + "/" + (pass + fail) + " bot checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("TEST CRASHED:", e); process.exit(2); });
