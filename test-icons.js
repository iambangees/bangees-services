const assert = require('assert'), fs = require('fs'), path = require('path');
const I = require('./site/icons.js');
assert(Object.keys(I.ICONS).length >= 28, 'icon count ' + Object.keys(I.ICONS).length);
for (const n of ['logoMark','rocket','telegram','xBrand','bolt','gift','phone','link','handshake','check','arrowRight','arrowUpRight','briefcase','gem','shieldHeart','chat','clipboardCheck','wallet','flag','compass','tv','book','swap','chevronDown','sparkles','tag','star','layers','shield'])
  assert(I.ICONS[n], 'missing icon ' + n);
// every icon renders an svg
for (const n of Object.keys(I.ICONS)) assert(I.icon(n, 20).startsWith('<svg'), n);

const html = fs.readFileSync(path.join(__dirname, 'site', 'index.html'), 'utf8');
const src = ['index.html', 'icons.js', 'sw.js'].map(f => fs.readFileSync(path.join(__dirname, 'site', f), 'utf8')).join('\n');
assert(!/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(src), 'emoji/glyph left in source');

// data-icon coverage: every referenced icon exists, plenty of slots
const used = [...html.matchAll(/data-icon="([^"]+)"/g)].map(m => m[1]);
assert(used.length >= 60, 'data-icon slots ' + used.length);
for (const n of used) assert(I.ICONS[n], 'data-icon not in registry: ' + n);

// SW check
assert(src.includes('bangees-services-v17'), 'sw version');
assert(src.includes('"./icons.js"'), 'sw assets icons.js');
assert(html.includes('<script src="icons.js"></script>'), 'icons.js loaded');

// EXACT CONTENT that must not change
for (const t of ['₦75,000', '₦180,000', '₦300,000', '₦15,000', '37 live projects', 'Thirty-seven',
  '₦10,000–₦30,000', '2–3 days', '5–7 days', 'Live in 2–7 days', '50% deposit',
  'https://x.com/iamBangees', 'https://iambangees.github.io/bangees-hub/',
  'https://discaro.vercel.app', 'https://iambangees.github.io/show-picker/',
  'https://iambangees.github.io/name-atlas/', 'https://iambangees.github.io/naira-lens/',
  'Get my free demo', 'Care Plan', 'per month, optional'])
  assert(html.includes(t), 'exact content missing: ' + t);
assert.strictEqual((html.match(/https:\/\/t\.me\/BangeesWebsitesBot/g) || []).length, 2, 'bot link must appear twice');
assert(html.includes('TELEGRAM_USERNAME = "iambangees"'), 'telegram username');
assert(html.includes('"Hello Bangees, I am interested in the " + plan + " package for my business."'), 'plan prefill exact');
assert(html.includes('"Hello Bangees, I would like a website for my business."'), 'generic prefill exact');
for (const p of ['data-plan="Launch (₦75,000)"', 'data-plan="Business (₦180,000)"', 'data-plan="Business Plus (from ₦300,000)"'])
  assert(html.includes(p), 'data-plan exact: ' + p);

console.log(`Bangees Services icon tests passed (${Object.keys(I.ICONS).length} icons, ${used.length} data-icon slots, exact content verified)`);
