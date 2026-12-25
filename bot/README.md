# Bangees lead bot (@BangeesWebsitesBot)

Telegram lead-generation bot for **Bangees — Websites for Businesses**.
It qualifies prospects in chat — one question at a time — saves each
confirmed lead to Cloudflare KV and notifies the owner instantly.

- **Code:** `bot/worker.js` — a single-file Cloudflare Worker, no build step.
  Same pattern as the TONScope bot (`iambangees/tonscope`).
- **Tests:** `node bot/test-bot.js` — mocked Telegram API + in-memory KV, no network.

## What prospects see

- `/start` — welcome + buttons: 🚀 Get my free demo · 💰 See packages · 👀 See examples
- **Lead flow** (7 questions, `/cancel` anytime): business name → what they do →
  location → current website situation → what they need → budget → WhatsApp number
  (loosely validated Nigerian format, skippable) → summary → Confirm / Start over.
  On confirm they're thanked and told to expect a reply within 24 hours.
- `/packages` — Launch ₦75,000 · Business ₦180,000 · Business Plus from ₦300,000 ·
  Care Plan ₦15,000/month, 50% deposit, free hosting.
- `/demos` — the three live demo sites. `/faq` — five short answers. `/help` — commands.
- Unknown text gets a friendly fallback with the main buttons.

## Owner view

- Every confirmed lead arrives in the owner chat as a formatted summary:
  all answers + the prospect's Telegram username/name + timestamp.
- `/leads` (owner only) — the last 10 stored leads, newest first.

## Storage & config

Cloudflare KV binding **`LEADS_KV`**:

| Key | Value |
|---|---|
| `session:<chatId>` | in-progress answers (1-hour TTL) |
| `lead:<ISO timestamp>:<chatId>` | one confirmed lead (JSON) |
| `owner_chat_id` | where lead notifications go |

Configuration is via Worker environment variables (`BOT_TOKEN`,
`SETUP_KEY`, `WEBHOOK_SECRET`) — never in code. `GET /` is a health line;
a wrong webhook path returns 404 and sends nothing.

If the KV binding is ever missing, the bot degrades gracefully: `/start`,
`/packages`, `/demos`, `/faq` still answer, and the demo flow politely sends
people to message @iambangees directly instead of crashing.
