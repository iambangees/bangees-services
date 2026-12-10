# Bangees lead bot (@BangeesWebsitesBot)

Telegram lead-generation bot for **Bangees — Websites for Businesses**.
It qualifies prospects in chat — one question at a time — saves each
confirmed lead to Cloudflare KV and notifies Abubakar instantly, so the
free-demo offer runs itself while he's busy.

- **Code:** `bot/worker.js` — a single-file Cloudflare Worker, no build step.
  Same pattern as the TONScope bot (`iambangees/tonscope`).
- **Setup:** `BOT_SETUP.md` at the repo root (BotFather + Cloudflare, phone-friendly).
- **Tests:** `node bot/test-bot.js` — mocked Telegram API + in-memory KV, no network.

## What prospects see

- `/start` — welcome + buttons: 🚀 Get my free demo · 💰 See packages · 👀 See examples
- **Lead flow** (7 questions, `/cancel` anytime): business name → what they do →
  location → current website situation → what they need → budget → WhatsApp number
  (loosely validated Nigerian format, skippable) → summary → Confirm / Start over.
  On confirm they're thanked and told Abubakar will message within 24 hours.
- `/packages` — Launch ₦75,000 · Business ₦180,000 · Business Plus from ₦300,000 ·
  Care Plan ₦15,000/month, 50% deposit, free hosting. Figures come verbatim from
  the freelance offer package; nothing is invented.
- `/demos` — the three live demo sites. `/faq` — five short answers. `/help` — commands.
- Unknown text gets a friendly fallback with the main buttons.

## What Abubakar sees

- `/claim <SETUP_KEY>` once — marks that chat as owner (stored in KV).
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

Secrets (Worker environment, never in code): `BOT_TOKEN`, `SETUP_KEY`,
`WEBHOOK_SECRET`. `GET /` is a health line; `GET /setup?key=…` registers the
webhook at `/webhook/<WEBHOOK_SECRET>` plus the command menu; a wrong webhook
path returns 404 and sends nothing.

If the KV binding is ever missing, the bot degrades gracefully: `/start`,
`/packages`, `/demos`, `/faq` still answer, and the demo flow politely sends
people to message @iambangees directly instead of crashing.
