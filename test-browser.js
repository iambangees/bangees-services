const puppeteer = require('/home/hatch/workspace/demo-video/node_modules/puppeteer');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, 'site'), types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] }); const page = await browser.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));
  let m = await page.evaluate(() => {
    const botBtns = [...document.querySelectorAll('a[href="https://t.me/BangeesWebsitesBot"]')];
    const tg = [...document.querySelectorAll('.tg-link')].map(a => a.href);
    const allText = document.body.innerText + ' ' + [...document.querySelectorAll('[placeholder],[aria-label],[title]')].map(e => (e.getAttribute('placeholder') || '') + (e.getAttribute('aria-label') || '') + (e.getAttribute('title') || '')).join(' ');
    return {
      svgs: document.querySelectorAll('svg.ic').length,
      text: allText,
      overflow: document.documentElement.scrollWidth - innerWidth,
      botCount: botBtns.length,
      heroHref: botBtns[0] ? botBtns[0].href : null,
      heroText: botBtns[0] ? botBtns[0].innerText.trim() : null,
      tg,
      x: [...document.querySelectorAll('a')].some(a => a.href === 'https://x.com/iamBangees'),
      hub: [...document.querySelectorAll('a')].some(a => a.href === 'https://iambangees.github.io/bangees-hub/'),
      checks: document.querySelectorAll('.card li svg.ic').length,
      chevrons: document.querySelectorAll('.faq summary .chev svg.ic').length,
    };
  });
  assert(m.svgs >= 60, 'svg count ' + m.svgs);
  assert(!/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(m.text), 'emoji in DOM');
  assert.strictEqual(m.botCount, 2, 'bot CTAs ' + m.botCount);
  assert.strictEqual(m.heroHref, 'https://t.me/BangeesWebsitesBot', 'hero CTA href exact');
  assert(m.heroText.includes('Get my free demo'), 'hero CTA text');
  assert(m.tg.length >= 5 && m.tg.every(h => h.startsWith('https://t.me/iambangees?text=')), 'tg-link hrefs ' + m.tg.join(','));
  assert(m.tg.some(h => decodeURIComponent(h).includes('Hello Bangees, I am interested in the Launch (₦75,000) package for my business.')), 'launch plan prefill');
  assert(m.tg.some(h => decodeURIComponent(h).includes('Hello Bangees, I am interested in the Business (₦180,000) package for my business.')), 'business plan prefill');
  assert(m.tg.some(h => decodeURIComponent(h).includes('Hello Bangees, I would like a website for my business.')), 'generic prefill');
  for (const t of ['₦75,000', '₦180,000', '₦300,000', '₦15,000', '38 live projects as proof', 'Thirty-eight live projects'])
    assert(m.text.includes(t), 'price/content in DOM: ' + t);
  assert(m.x && m.hub, 'x + hub links');
  assert(m.checks >= 17, 'check icons ' + m.checks);
  assert.strictEqual(m.chevrons, 6, 'faq chevrons');
  assert(m.overflow <= 1, 'desktop overflow ' + m.overflow);
  // scroll through to trigger rise-in before screenshot
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); } window.scrollTo(0, 0); });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(__dirname, 'test-screenshot-desktop.png'), fullPage: true });
  await page.setViewport({ width: 360, height: 740 });
  await new Promise(r => setTimeout(r, 400));
  m = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth }));
  assert(m.overflow <= 1, 'mobile overflow ' + m.overflow);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 70)); } window.scrollTo(0, 0); });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(__dirname, 'test-screenshot-mobile.png'), fullPage: true });
  assert(!errors.length, errors.join('; '));
  await browser.close(); server.close();
  console.log('Bangees Services browser tests passed (zero-emoji DOM, exact CTAs/prices, tg prefills, responsive)');
})().catch(e => { console.error(e); server.close(); process.exit(1); });
