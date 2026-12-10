/* Bangees lead bot — @BangeesWebsitesBot
   "Bangees — Websites for Businesses"
   A single-file Cloudflare Worker (no build step). It qualifies website
   prospects in chat, one question at a time, saves each confirmed lead to
   Cloudflare KV and notifies Abubakar. See BOT_SETUP.md at the repo root
   for the tap-by-tap setup, and bot/README.md for how it works.

   Secrets come from the Worker's environment — NEVER from this file:
     BOT_TOKEN       the token BotFather issued for @BangeesWebsitesBot
     SETUP_KEY       a long random string you invent; guards /setup + /claim
     WEBHOOK_SECRET  a long random string you invent; sent by Telegram as
                     the X-Telegram-Bot-Api-Secret-Token header on /webhook
   Storage: KV binding LEADS_KV (sessions, leads, owner chat id).
   There is deliberately no token anywhere in this code. */

"use strict";

var SERVICES_URL = "https://iambangees.github.io/bangees-services/";
var OWNER_URL = "https://t.me/iambangees";
var DEMOS = [
  { name: "Sekem Sky — restaurant, Lekki", url: "https://iambangees.github.io/bangees-demos/sekem-sky/" },
  { name: "Oriri — restaurant, Ikeja", url: "https://iambangees.github.io/bangees-demos/oriri/" },
  { name: "Amala Tohsure — restaurant, Akoka", url: "https://iambangees.github.io/bangees-demos/amala-tohsure/" }
];
var SESSION_TTL = 3600; // seconds

var COMMANDS = [
  { command: "start", description: "Start — get a free website demo" },
  { command: "demo", description: "Answer a few questions, get a free demo" },
  { command: "packages", description: "Prices: Launch, Business, Business Plus" },
  { command: "demos", description: "See examples of recent work" },
  { command: "faq", description: "Common questions, answered" },
  { command: "cancel", description: "Stop the questions and start over" },
  { command: "help", description: "List the commands" }
];

var MAIN_BUTTONS = [
  [{ text: "🚀 Get my free demo", callback_data: "lead:start" }],
  [{ text: "💰 See packages", callback_data: "menu:packages" },
   { text: "👀 See examples", callback_data: "menu:demos" }]
];

var WELCOME_TEXT =
  "Welcome to Bangees 👋\n\n" +
  "I build websites for Nigerian businesses — fast, phone-friendly, and with no yearly hosting bill. " +
  "You see a free one-page demo with your real business name on it before you pay anything.\n\n" +
  "20+ live projects you can open on your phone right now. Tap a button to begin:";

var PACKAGES_TEXT =
  "💰 Bangees packages\n\n" +
  "🚀 Launch — ₦75,000\n" +
  "One-page website: business intro, services, photos, prices if you want them. " +
  "Tap-to-chat WhatsApp button, tap-to-call, Google Maps embedded. " +
  "Free hosting, no yearly hosting fee. Delivered in 2–3 days, 2 rounds of revisions.\n\n" +
  "⭐ Business — ₦180,000 (most popular)\n" +
  "Everything in Launch, up to 5 pages (Home, About, Services, Gallery, Contact), " +
  "an enquiry/booking form that lands in your WhatsApp or email, Google Business Profile set up, basic SEO. " +
  "Delivered in 5–7 days, 2 rounds of revisions.\n\n" +
  "🛍 Business Plus — from ₦300,000\n" +
  "Everything in Business, plus a product catalogue or menu with prices and ordering via WhatsApp or a payment link. " +
  "Custom builds quoted per project.\n\n" +
  "🛠 Care Plan (optional) — ₦15,000/month\n" +
  "Small updates done for you, a monthly check that everything is live, priority fixes.\n\n" +
  "How payment works: 50% deposit starts the build, balance on launch day when your site is live. " +
  "Hosting is free — the only yearly cost is your domain name (roughly ₦10,000–₦30,000/year, paid at cost, registered in your name).";

var FAQ_TEXT =
  "❓ Common questions\n\n" +
  "How long does it take?\n" +
  "Launch (one page): 2–3 days. Business (up to 5 pages): 5–7 days. Timelines start when your deposit and content are both in.\n\n" +
  "What does hosting cost?\n" +
  "Nothing yearly — your site runs on free professional hosting, so there's no ₦20,000–₦100,000 hosting bill. " +
  "The only yearly cost is your domain name, roughly ₦10,000–₦30,000, paid at cost and registered in your name.\n\n" +
  "How does payment work?\n" +
  "50% deposit starts the build, 50% when the site goes live. No deposit, no build — that protects both of us.\n\n" +
  "What do you need from me?\n" +
  "Your logo, photos and text (services, prices if you want them shown). I can help polish the wording — I won't invent your prices.\n\n" +
  "How does the free demo work?\n" +
  "Answer the few questions here and I'll build a free one-page demo with your real business name on it. " +
  "You see it first and decide — no pressure if it's not for you.";

var HELP_TEXT =
  "Bangees bot commands:\n" +
  "/demo — answer a few questions, get a free website demo\n" +
  "/packages — prices and what's included\n" +
  "/demos — examples of recent work\n" +
  "/faq — common questions\n" +
  "/cancel — stop the questions and start over\n\n" +
  "Prefer to talk directly? Message Abubakar: " + OWNER_URL;

function demosText() {
  var lines = ["👀 Examples of recent work", ""];
  for (var i = 0; i < DEMOS.length; i++) lines.push("• " + DEMOS[i].name + "\n" + DEMOS[i].url);
  lines.push("");
  lines.push("Full packages and more examples: " + SERVICES_URL);
  return lines.join("\n");
}

/* ---------- Telegram API ---------- */
function apiCall(env, method, payload) {
  return fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {})
  }).then(function (r) { return r.json(); }).catch(function (e) {
    return { ok: false, description: String(e) };
  });
}
function sendMessage(env, chatId, text, extra) {
  var payload = { chat_id: chatId, text: text, disable_web_page_preview: true };
  if (extra) for (var k in extra) payload[k] = extra[k];
  return apiCall(env, "sendMessage", payload);
}
function buttons(rows) { return { reply_markup: { inline_keyboard: rows } }; }

/* ---------- KV storage (graceful when the binding is absent) ---------- */
function hasKv(env) {
  return !!(env && env.LEADS_KV && typeof env.LEADS_KV.get === "function" && typeof env.LEADS_KV.put === "function");
}
function kvGet(env, key) {
  if (!hasKv(env)) return Promise.resolve(null);
  return env.LEADS_KV.get(key).catch(function () { return null; });
}
function kvPut(env, key, value, opts) {
  if (!hasKv(env)) return Promise.resolve(false);
  return env.LEADS_KV.put(key, value, opts).then(function () { return true; }).catch(function () { return false; });
}
function kvDelete(env, key) {
  if (!hasKv(env) || typeof env.LEADS_KV.delete !== "function") return Promise.resolve(false);
  return env.LEADS_KV.delete(key).then(function () { return true; }).catch(function () { return false; });
}
function sessionKey(chatId) { return "session:" + chatId; }
function getSession(env, chatId) {
  return kvGet(env, sessionKey(chatId)).then(function (raw) {
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  });
}
function saveSession(env, chatId, session) {
  return kvPut(env, sessionKey(chatId), JSON.stringify(session), { expirationTtl: SESSION_TTL });
}
function clearSession(env, chatId) { return kvDelete(env, sessionKey(chatId)); }

/* ---------- lead flow definition ---------- */
var WEBSITE_OPTIONS = {
  "site:no": "No website yet",
  "site:old": "Old website",
  "site:social": "Only Instagram/socials"
};
var NEED_OPTIONS = {
  "need:one": "One-page website",
  "need:full": "Full website (up to 5 pages)",
  "need:menu": "Menu / catalogue with prices",
  "need:advise": "Not sure — advise me"
};
var BUDGET_OPTIONS = {
  "budget:under": "Under ₦75,000",
  "budget:mid": "₦75,000 – ₦180,000",
  "budget:high": "₦180,000+",
  "budget:exploring": "Just exploring"
};

function validPhone(raw) {
  var s = String(raw || "").replace(/[\s\-()]/g, "");
  return /^0\d{10}$/.test(s) || /^\+234\d{10}$/.test(s) || /^234\d{10}$/.test(s);
}
function cleanText(raw, max) {
  return String(raw || "").trim().slice(0, max || 200);
}

function askStep(env, chatId, session) {
  var step = session.step;
  if (step === "business") {
    return sendMessage(env, chatId,
      "Let's build your free demo 🚀\n\nQuestion 1 of 7: what's your business name?\n(Type /cancel anytime to stop.)");
  }
  if (step === "what") {
    return sendMessage(env, chatId,
      "Question 2 of 7: what does " + session.data.business + " do?\n(e.g. restaurant, salon, boutique, car dealer, clinic)");
  }
  if (step === "location") {
    return sendMessage(env, chatId, "Question 3 of 7: where are you located? (city / area, e.g. Lekki, Lagos)");
  }
  if (step === "website") {
    return sendMessage(env, chatId, "Question 4 of 7: do you have a website now?", buttons([
      [{ text: "No website yet", callback_data: "site:no" }],
      [{ text: "Old website", callback_data: "site:old" }],
      [{ text: "Only Instagram/socials", callback_data: "site:social" }]
    ]));
  }
  if (step === "need") {
    return sendMessage(env, chatId, "Question 5 of 7: what do you need?", buttons([
      [{ text: "One-page website", callback_data: "need:one" }],
      [{ text: "Full website (up to 5 pages)", callback_data: "need:full" }],
      [{ text: "Menu / catalogue with prices", callback_data: "need:menu" }],
      [{ text: "Not sure — advise me", callback_data: "need:advise" }]
    ]));
  }
  if (step === "budget") {
    return sendMessage(env, chatId, "Question 6 of 7: what's your budget range?", buttons([
      [{ text: "Under ₦75,000", callback_data: "budget:under" }],
      [{ text: "₦75,000 – ₦180,000", callback_data: "budget:mid" }],
      [{ text: "₦180,000+", callback_data: "budget:high" }],
      [{ text: "Just exploring", callback_data: "budget:exploring" }]
    ]));
  }
  if (step === "phone") {
    return sendMessage(env, chatId,
      "Last one — question 7 of 7: what's your WhatsApp number?\n" +
      "That's where Abubakar will send your free demo. (e.g. 08012345678)",
      buttons([[{ text: "Skip — I'll chat here instead", callback_data: "phone:skip" }]]));
  }
  if (step === "summary") {
    return sendMessage(env, chatId, summaryText(session.data, true), buttons([
      [{ text: "✅ Confirm — send it", callback_data: "lead:confirm" }],
      [{ text: "↩️ Start over", callback_data: "lead:restart" }]
    ]));
  }
  return Promise.resolve();
}

function summaryText(d, forProspect) {
  var lines = [forProspect ? "Here's what I have — look right?" : "🔔 New Bangees lead", ""];
  lines.push("🏢 Business: " + (d.business || "—"));
  lines.push("🛠 What they do: " + (d.what || "—"));
  lines.push("📍 Location: " + (d.location || "—"));
  lines.push("🌐 Website now: " + (d.website || "—"));
  lines.push("🎯 Needs: " + (d.need || "—"));
  lines.push("💰 Budget: " + (d.budget || "—"));
  lines.push("📱 WhatsApp: " + (d.phone || "skipped — chat on Telegram"));
  return lines.join("\n");
}

function ownerLeadText(lead) {
  var who = lead.from && lead.from.username ? "@" + lead.from.username :
    (lead.from && lead.from.first_name ? lead.from.first_name : "unknown");
  return summaryText(lead.data, false) + "\n" +
    "👤 Telegram: " + who + " (chat " + lead.chat_id + ")\n" +
    "🕐 " + lead.created_at;
}

function startLeadFlow(env, chatId, from) {
  if (!hasKv(env)) {
    return sendMessage(env, chatId,
      "The demo form is briefly unavailable here — no wahala. Message Abubakar directly and he'll sort you out: " + OWNER_URL,
      buttons([[{ text: "💬 Chat with Abubakar", url: OWNER_URL }]]));
  }
  var session = {
    step: "business",
    data: {},
    from: {
      id: from && from.id != null ? from.id : null,
      username: from && from.username ? from.username : null,
      first_name: from && from.first_name ? from.first_name : null
    }
  };
  return saveSession(env, chatId, session).then(function () { return askStep(env, chatId, session); });
}

function advance(env, chatId, session, nextStep) {
  session.step = nextStep;
  return saveSession(env, chatId, session).then(function () { return askStep(env, chatId, session); });
}

function confirmLead(env, chatId, session) {
  var now = new Date().toISOString();
  var lead = { created_at: now, chat_id: chatId, from: session.from || {}, data: session.data };
  var key = "lead:" + now + ":" + chatId;
  return kvPut(env, key, JSON.stringify(lead)).then(function () {
    return clearSession(env, chatId);
  }).then(function () {
    return kvGet(env, "owner_chat_id");
  }).then(function (ownerId) {
    var jobs = [];
    if (ownerId) jobs.push(sendMessage(env, ownerId, ownerLeadText(lead)));
    jobs.push(sendMessage(env, chatId,
      "Thank you! ✅ Your details are with Abubakar — he'll message you within 24 hours with next steps for your free demo.\n\n" +
      "Want to talk sooner, or look around while you wait?",
      buttons([
        [{ text: "💬 Chat with Abubakar", url: OWNER_URL }],
        [{ text: "🌐 See packages & examples", url: SERVICES_URL }]
      ])));
    return Promise.all(jobs);
  });
}

/* ---------- commands ---------- */
function parseCommand(text) {
  var m = /^\/([a-zA-Z]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(text.trim());
  if (!m) return null;
  return { cmd: m[1].toLowerCase(), arg: (m[2] || "").trim() };
}

function handleTextStep(env, chatId, session, text) {
  var value = cleanText(text);
  if (session.step === "business") {
    if (!value) return sendMessage(env, chatId, "I didn't catch that — what's your business name?");
    session.data.business = value;
    return advance(env, chatId, session, "what");
  }
  if (session.step === "what") {
    if (!value) return sendMessage(env, chatId, "Tell me small — what does your business do? (e.g. restaurant, salon, shop)");
    session.data.what = value;
    return advance(env, chatId, session, "location");
  }
  if (session.step === "location") {
    if (!value) return sendMessage(env, chatId, "Which city / area are you in? (e.g. Ikeja, Lagos)");
    session.data.location = value;
    return advance(env, chatId, session, "website");
  }
  if (session.step === "phone") {
    if (!validPhone(value)) {
      return sendMessage(env, chatId,
        "That number doesn't look complete — a Nigerian WhatsApp number is 11 digits starting with 0 (e.g. 08012345678), or +234…\nTry again, or tap Skip.",
        buttons([[{ text: "Skip — I'll chat here instead", callback_data: "phone:skip" }]]));
    }
    session.data.phone = value.replace(/[\s\-()]/g, "");
    return advance(env, chatId, session, "summary");
  }
  if (session.step === "website" || session.step === "need" || session.step === "budget" || session.step === "summary") {
    return sendMessage(env, chatId, "Tap one of the buttons above 👆 — or send /cancel to start over.");
  }
  return Promise.resolve();
}

function handleLeads(env, chatId) {
  return kvGet(env, "owner_chat_id").then(function (ownerId) {
    if (!ownerId || String(ownerId) !== String(chatId)) {
      return sendMessage(env, chatId, "That one's for Abubakar only 🙂 Tap /demo if you'd like a free website demo.");
    }
    if (!hasKv(env) || typeof env.LEADS_KV.list !== "function") {
      return sendMessage(env, chatId, "KV isn't bound, so there are no stored leads to list.");
    }
    return env.LEADS_KV.list({ prefix: "lead:" }).then(function (res) {
      var keys = (res.keys || []).map(function (k) { return k.name; }).sort().reverse().slice(0, 10);
      if (!keys.length) return sendMessage(env, chatId, "No leads yet. Share the bot link and they'll land here.");
      return Promise.all(keys.map(function (k) { return kvGet(env, k); })).then(function (raws) {
        var parts = ["📋 Last " + keys.length + " lead(s), newest first:"];
        raws.forEach(function (raw) {
          if (!raw) return;
          try { parts.push(ownerLeadText(JSON.parse(raw))); } catch (e) { /* skip corrupt */ }
        });
        return sendMessage(env, chatId, parts.join("\n\n———\n\n"));
      });
    });
  });
}

function handleMessage(msg, env) {
  var chatId = msg.chat && msg.chat.id;
  if (chatId == null) return Promise.resolve();
  var text = typeof msg.text === "string" ? msg.text : null;
  if (text == null) return Promise.resolve(); // stickers/photos: stay quiet
  var parsed = parseCommand(text);

  if (parsed) {
    if (parsed.cmd === "cancel") {
      return clearSession(env, chatId).then(function () {
        return sendMessage(env, chatId, "No wahala — cancelled. Whenever you're ready:", buttons(MAIN_BUTTONS));
      });
    }
    if (parsed.cmd === "start") return sendMessage(env, chatId, WELCOME_TEXT, buttons(MAIN_BUTTONS));
    if (parsed.cmd === "demo") return startLeadFlow(env, chatId, msg.from);
    if (parsed.cmd === "packages") {
      return sendMessage(env, chatId, PACKAGES_TEXT, buttons([
        [{ text: "🚀 Get my free demo", callback_data: "lead:start" }],
        [{ text: "🌐 Full details", url: SERVICES_URL }]
      ]));
    }
    if (parsed.cmd === "demos") {
      return sendMessage(env, chatId, demosText(), buttons([
        [{ text: "🚀 Get my free demo", callback_data: "lead:start" }]
      ]));
    }
    if (parsed.cmd === "faq") {
      return sendMessage(env, chatId, FAQ_TEXT, buttons([
        [{ text: "🚀 Get my free demo", callback_data: "lead:start" }]
      ]));
    }
    if (parsed.cmd === "help") return sendMessage(env, chatId, HELP_TEXT, buttons(MAIN_BUTTONS));
    if (parsed.cmd === "claim") {
      if (!env.SETUP_KEY || parsed.arg !== env.SETUP_KEY) {
        return sendMessage(env, chatId, "That key doesn't match, so I can't hand over the owner seat.");
      }
      if (!hasKv(env)) {
        return sendMessage(env, chatId, "Key accepted — but KV (LEADS_KV) isn't bound yet, so I can't store the owner. Bind KV in Cloudflare, then /claim again.");
      }
      return kvPut(env, "owner_chat_id", String(chatId)).then(function () {
        return sendMessage(env, chatId,
          "✅ You're the owner now, Abubakar. Every confirmed lead will land in this chat. Send /leads anytime to see the last 10.");
      });
    }
    if (parsed.cmd === "leads") return handleLeads(env, chatId);
    return sendMessage(env, chatId, HELP_TEXT, buttons(MAIN_BUTTONS));
  }

  /* plain text: mid-flow answer, or friendly fallback */
  return getSession(env, chatId).then(function (session) {
    if (session && session.step) return handleTextStep(env, chatId, session, text);
    return sendMessage(env, chatId,
      "Hello! 👋 I help businesses get a website — starting with a free demo. What would you like?",
      buttons(MAIN_BUTTONS));
  });
}

/* ---------- button callbacks ---------- */
function handleCallback(cb, env) {
  var chatId = cb.message && cb.message.chat && cb.message.chat.id;
  var data = cb.data || "";
  var ack = apiCall(env, "answerCallbackQuery", { callback_query_id: cb.id });
  if (chatId == null) return ack;

  function withSession(fn) {
    return ack.then(function () { return getSession(env, chatId); }).then(function (session) {
      if (!session) {
        return sendMessage(env, chatId,
          "That session don expire — no wahala, let's start fresh:", buttons(MAIN_BUTTONS));
      }
      return fn(session);
    });
  }

  if (data === "lead:start") return ack.then(function () { return startLeadFlow(env, chatId, cb.from); });
  if (data === "menu:packages") {
    return ack.then(function () {
      return sendMessage(env, chatId, PACKAGES_TEXT, buttons([
        [{ text: "🚀 Get my free demo", callback_data: "lead:start" }],
        [{ text: "🌐 Full details", url: SERVICES_URL }]
      ]));
    });
  }
  if (data === "menu:demos") {
    return ack.then(function () {
      return sendMessage(env, chatId, demosText(), buttons([
        [{ text: "🚀 Get my free demo", callback_data: "lead:start" }]
      ]));
    });
  }
  if (WEBSITE_OPTIONS[data]) {
    return withSession(function (s) { s.data.website = WEBSITE_OPTIONS[data]; return advance(env, chatId, s, "need"); });
  }
  if (NEED_OPTIONS[data]) {
    return withSession(function (s) { s.data.need = NEED_OPTIONS[data]; return advance(env, chatId, s, "budget"); });
  }
  if (BUDGET_OPTIONS[data]) {
    return withSession(function (s) { s.data.budget = BUDGET_OPTIONS[data]; return advance(env, chatId, s, "phone"); });
  }
  if (data === "phone:skip") {
    return withSession(function (s) { s.data.phone = null; return advance(env, chatId, s, "summary"); });
  }
  if (data === "lead:confirm") {
    return withSession(function (s) { return confirmLead(env, chatId, s); });
  }
  if (data === "lead:restart") {
    return ack.then(function () { return startLeadFlow(env, chatId, cb.from); });
  }
  return ack;
}

function handleUpdate(update, env) {
  var jobs = [];
  try {
    if (update && update.message) jobs.push(handleMessage(update.message, env));
    else if (update && update.callback_query) jobs.push(handleCallback(update.callback_query, env));
  } catch (e) {
    console.error("handler error:", e);
  }
  return Promise.all(jobs).catch(function (e) { console.error("update error:", e); });
}

/* ---------- setup + routing ---------- */
function textResponse(body, status) {
  return new Response(body, { status: status || 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

function handleSetup(request, env) {
  var url = new URL(request.url);
  if (!env.SETUP_KEY || url.searchParams.get("key") !== env.SETUP_KEY) {
    return Promise.resolve(textResponse("Forbidden — wrong or missing setup key.", 403));
  }
  if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) {
    return Promise.resolve(textResponse("BOT_TOKEN or WEBHOOK_SECRET secret is not set on this Worker yet — add them in Cloudflare, then open this URL again.", 500));
  }
  var hookUrl = url.origin + "/webhook";
  return apiCall(env, "setWebhook", {
      url: hookUrl,
      secret_token: env.WEBHOOK_SECRET,
      allowed_updates: ["message", "callback_query"]
    })
    .then(function (wh) {
      return apiCall(env, "setMyCommands", { commands: COMMANDS }).then(function (cmds) {
        return textResponse(
          "Bangees lead bot setup complete.\n" +
          "Webhook → " + hookUrl + " : " + (wh.ok ? "ok" : "FAILED (" + (wh.description || "unknown error") + ")") + "\n" +
          "Commands registered: " + (cmds.ok ? "ok" : "FAILED (" + (cmds.description || "unknown error") + ")") + "\n" +
          "KV bound: " + (hasKv(env) ? "yes" : "NO — bind LEADS_KV or leads can't be saved") + "\n" +
          "Now open @BangeesWebsitesBot in Telegram, send /start, then /claim <your SETUP_KEY> to become the owner.", 200);
      });
    });
}

function handleFetch(request, env) {
  var url = new URL(request.url);
  if (url.pathname === "/setup") return handleSetup(request, env);
  if (url.pathname === "/webhook" || url.pathname.indexOf("/webhook/") === 0) {
    var secret = url.pathname === "/webhook"
      ? request.headers.get("x-telegram-bot-api-secret-token")
      : url.pathname.slice("/webhook/".length);
    if (!env.WEBHOOK_SECRET || secret !== env.WEBHOOK_SECRET) {
      return Promise.resolve(textResponse("Not found", 404));
    }
    return request.json().then(function (update) {
      return handleUpdate(update, env).then(function () { return textResponse("ok", 200); });
    }).catch(function () { return textResponse("Bad update", 400); });
  }
  if (url.pathname === "/") {
    return Promise.resolve(textResponse("Bangees lead bot (@BangeesWebsitesBot) is running. Open Telegram and send it /start.", 200));
  }
  return Promise.resolve(textResponse("Not found", 404));
}

var worker = { fetch: handleFetch };
/* Exposed for the Node tests in bot/test-bot.js — ignored by Cloudflare. */
worker._test = {
  handleUpdate: handleUpdate,
  handleFetch: handleFetch,
  parseCommand: parseCommand,
  validPhone: validPhone,
  summaryText: summaryText,
  hasKv: hasKv
};
export default worker;
