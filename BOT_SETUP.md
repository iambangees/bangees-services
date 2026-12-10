# Bangees lead bot — setup guide

Your lead-generation bot: prospects answer a few questions in Telegram, and
every confirmed lead lands in your chat. Setup is about 15 minutes, all free,
doable from your phone. One small step at a time — finish each before the next.

> **The one rule that matters:** the bot token goes **only** into Cloudflare's
> secret box in Step 4. **Never paste the bot token in chat** — not here, not
> to Muse, not in a screenshot, not in code. If a token is ever shared
> anywhere, rotate it (last section) and use the fresh one.

---

## Step 1 — Create the bot in BotFather

1. Open **@BotFather** in Telegram and send `/newbot`.
2. It asks for a **name** — send exactly:
   `Bangees — Websites for Businesses`
3. It asks for a **username** — send exactly:
   `BangeesWebsitesBot`
   (If Telegram says it's taken, try `BangeesWebsitesNG_bot` and tell Muse the final username.)
4. BotFather replies with your **token** (a long string with a colon in it).
   Keep that message open — you'll copy the token once in Step 4, and nowhere else.

## Step 2 — Dress the bot up (description + about)

Still in @BotFather:

1. Send `/setdescription`, pick **@BangeesWebsitesBot**, then send:
   `Websites for Nigerian businesses — fast, phone-friendly, no yearly hosting bill. Tap Start and answer a few questions to get a free one-page demo with your real business name on it before you pay anything.`
2. Send `/setabouttext`, pick **@BangeesWebsitesBot**, then send:
   `Bangees builds websites for businesses. Free demo first, 50% deposit to start, free hosting. Packages from ₦75,000.`

## Step 3 — Create the Cloudflare Worker

1. Go to **dash.cloudflare.com** and log in (same account as your other bots).
2. **Workers & Pages** → **Create** → **Create Worker**.
3. Name it `bangees-lead-bot` → **Deploy** (placeholder for now).
4. Click **Edit code**. Select everything and delete it.
5. Open the bot code: **github.com/iambangees/bangees-services/blob/main/bot/worker.js**
   → click **Raw** → select all → copy. Paste it into the Cloudflare editor.
6. Click **Save and deploy** (top right).

Your worker's address will look like `bangees-lead-bot.<your-name>.workers.dev`
— you'll need it in Step 6. (If pasting on the phone misbehaves like last
time, say so — Muse can do the code paste through the browser for you.
Only the secrets stay in your hands.)

## Step 4 — Add the three secrets

Open your worker → **Settings** → **Variables and Secrets** → **Add** each of
these, type **Secret** for all three:

| Name | Value |
|---|---|
| `BOT_TOKEN` | The token from BotFather in Step 1 — paste it here and nowhere else |
| `SETUP_KEY` | A long random string you invent (24+ characters, letters + numbers) |
| `WEBHOOK_SECRET` | A *different* long random string you invent |

Write `SETUP_KEY` down somewhere private — you need it twice (Steps 6 and 7).
If the dashboard offers **Deploy** after saving, click it.

## Step 5 — Create the KV storage and bind it

This is where leads are saved. Don't skip it — without it the bot can't
store leads.

1. In Cloudflare: **Workers & Pages** → **KV** → **Create a namespace**.
2. Name it `bangees-leads` → **Create**.
3. Go back to your **bangees-lead-bot** worker → **Settings** → **Bindings** →
   **Add** → **KV namespace**.
4. Variable name: `LEADS_KV` — namespace: `bangees-leads` → **Deploy** / save.

## Step 6 — Connect Telegram to the Worker (one link, once)

Open this address in your browser, replacing the two parts in brackets:

```
https://bangees-lead-bot.<your-name>.workers.dev/setup?key=<your SETUP_KEY>
```

It should answer:

```
Bangees lead bot setup complete.
Webhook → https://…/webhook/… : ok
Commands registered: ok
KV bound: yes
```

If it says `KV bound: NO`, redo Step 5, then open the link again.

## Step 7 — Claim the owner seat

1. In Telegram, open **@BangeesWebsitesBot** and send `/start` — you should
   get the welcome with the three buttons.
2. Send `/claim ` followed by your SETUP_KEY (same one from Step 4).
   The bot replies "✅ You're the owner now…" — from then on, every lead
   lands in this chat. (Nobody else can claim it without the key.)

## Step 8 — Test checklist

Run through these yourself before sharing the bot link:

- [ ] `/start` → welcome + 🚀 Get my free demo / 💰 See packages / 👀 See examples
- [ ] Tap **💰 See packages** → ₦75,000 / ₦180,000 / from ₦300,000 / ₦15,000/month
- [ ] Tap **👀 See examples** → the three demo links open
- [ ] Tap **🚀 Get my free demo** and answer all 7 questions as a fake business
- [ ] At the summary, tap **✅ Confirm** → thank-you message arrives
- [ ] …and a 🔔 New Bangees lead summary lands in your owner chat
- [ ] `/leads` → your test lead is listed
- [ ] Start the flow again, send `/cancel` halfway → it resets cleanly

All ticked? Your bot link is **t.me/BangeesWebsitesBot** — put it in your
channel, your status, and anywhere prospects find you.

---

## If a token was ever shared — rotate it

1. BotFather → `/mybots` → **@BangeesWebsitesBot** → **API Token** →
   **Revoke current token**. BotFather shows a **new** token.
2. Cloudflare → worker → **Settings** → **Variables and Secrets** → edit
   `BOT_TOKEN` → paste the **new** token → save/deploy.
3. That's all — Step 6 does not need repeating. Send `/start` to confirm.

<!-- Lead bot deploys from this repo via Cloudflare Workers Builds (connected 2026-12-10). -->
