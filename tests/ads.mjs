// Kontrola reklamných pozícií na skúšobných kampaniach:
// MONETIZATION=on ADS_DEMO=1 npm run build && npx astro preview --port 4322 &
// node tests/ads.mjs http://localhost:4322 [priečinok-na-screenshoty]
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = (process.argv[2] ?? 'http://localhost:4322').replace(/\/$/, '');
const shots = process.argv[3];
let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? 'OK ' : 'CHYBA'} ${msg}`);
  if (!ok) failed++;
};
const browser = await chromium.launch();
for (const [name, viewport] of [['pc', { width: 1366, height: 768 }], ['mobil', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport });
  const slots = () => page.locator('.ad').evaluateAll((els) => [...new Set(els.map((e) => e.dataset.ad.replace('skuska-', '')))].sort().join());
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  check((await slots()) === 'footer,header-strip,in-grid', `${name}: pozície na úvode (${await slots()})`);
  check((await page.locator('.ad .ad-label').allTextContents()).every((t) => t.startsWith('Reklama · ')), `${name}: každá reklama má štítok`);
  check((await page.locator('.ad a').evaluateAll((els) => els.every((a) => a.rel === 'sponsored noopener' && a.href.includes('utm_campaign=')))), `${name}: rel a UTM`);
  const order = () => page.locator('#productsGrid > *').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => (e.classList.contains('ad') ? 'R' : 'k')).join(''));
  check(/^(k{12}R){3}k+$/.test(await order()), `${name}: reklama po každom 12. produkte, najviac 3×`);
  check((await page.locator('.card').first().locator('.ad-label').textContent()) === 'Sponzorované', `${name}: sponzorovaný produkt je prvý a označený`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: bez posunu do strany`);
  if (shots) await page.screenshot({ path: `${shots}/reklama-${name}.png`, clip: { x: 0, y: 0, width: viewport.width, height: 2600 }, fullPage: true });
  await page.selectOption('#sortSelect', 'price-asc');
  const prices = await page.locator('.card:visible').evaluateAll((els) => els.map((e) => Number(e.dataset.price)));
  check(prices.every((p, i) => !i || prices[i - 1] <= p), `${name}: pri zoradení podľa ceny sponzorované neskáču dopredu`);
  await page.fill('#searchInput', 'klarstein');
  const n = await page.locator('.card:visible').count();
  check(((await order()).match(/R/g) ?? []).length === Math.min(3, Math.floor(n / 12)), `${name}: po filtrovaní na ${n} produktov sedí počet reklám`);
  await page.goto(`${base}/kava/`, { waitUntil: 'domcontentloaded' });
  check((await slots()).includes('category-top'), `${name}: reklama nad výpisom kategórie`);
  await page.goto(base + (await page.locator('.card .product-title a').first().getAttribute('href')), { waitUntil: 'domcontentloaded' });
  check((await slots()) === 'footer,header-strip,product-sidebar', `${name}: pozície na detaile (${await slots()})`);
  await page.goto(`${base}/kontakt/`, { waitUntil: 'domcontentloaded' });
  check((await slots()) === '', `${name}: právne stránky sú bez reklamy`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
