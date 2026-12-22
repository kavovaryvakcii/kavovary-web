// Smoke test úvodnej stránky v prehliadači.
// Použitie: npm run build && npx astro preview --port 4321 &
//           node tests/smoke.mjs http://localhost:4321/ [priečinok-na-screenshoty]
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';

// Playwright nie je závislosťou projektu (v CI ani na UAT ho netreba); berie sa globálne nainštalovaný.
const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2] ?? 'http://localhost:4321/';
const shotsDir = process.argv[3];
const live = new URL('../src/data/products.live.json', import.meta.url);
const products = JSON.parse(readFileSync(existsSync(live) ? live : new URL('../src/data/products.json', import.meta.url)));

let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? 'OK ' : 'CHYBA'} ${msg}`);
  if (!ok) failed++;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.dismiss());

const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
check(resp?.status() === 200, `úvod vráti 200 (${resp?.status()})`);

const visible = () => page.locator('.card:visible').count();
check((await page.locator('.card').count()) === products.length, `počet kariet = ${products.length}`);
check((await page.locator('#resultsCount').textContent()) === `Zobrazených akcií: ${products.length}`, 'text „Zobrazených akcií“');
check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, 'UAT stránka má noindex');

// Záložka Káva
await page.click('.tab-btn[data-cat="kava"]');
const kava = products.filter((p) => p.category === 'kava').length;
check((await visible()) === kava, `záložka Káva ukáže ${kava} produktov`);

// Značky abecedne, „Iné“ na konci
const brandNames = (await page.locator('#brandFilter option').allTextContents())
  .slice(1)
  .map((t) => t.replace(/ \(\d+\)$/, ''));
const withoutOther = brandNames.filter((n) => n !== 'Iné');
const expected = [...withoutOther].sort((a, b) => a.localeCompare(b, 'sk', { sensitivity: 'base' }));
check(JSON.stringify(withoutOther) === JSON.stringify(expected), `značky abecedne: ${brandNames.slice(0, 4).join(', ')}…`);
check(!brandNames.includes('Iné') || brandNames.at(-1) === 'Iné', '„Iné“ je posledné');

// Filter značky
const firstBrand = await page.locator('#brandFilter option').nth(1).getAttribute('value');
await page.selectOption('#brandFilter', firstBrand);
const brandCount = products.filter((p) => p.category === 'kava' && p.brandKey === firstBrand).length;
check((await visible()) === brandCount, `filter značky „${firstBrand}“ ukáže ${brandCount}`);
await page.selectOption('#brandFilter', 'all');

// Hľadanie bez diakritiky
await page.click('.tab-btn[data-cat="all"]');
await page.fill('#searchInput', 'kavovar');
check((await visible()) > 0, `hľadanie „kavovar“ nájde ${await visible()} produktov`);
await page.fill('#searchInput', '');

// Podkategórie pri každej záložke: „Všetky …“ prvé, potom abecedne, „Ostatné …“ posledné
const OTHER = { kavovary: 'Ostatné kávovary', kava: 'Ostatná káva', rucna: 'Ostatná ručná príprava', prislusenstvo: 'Ostatné príslušenstvo' };
for (const cat of ['kavovary', 'kava', 'rucna', 'prislusenstvo']) {
  await page.click(`.tab-btn[data-cat="${cat}"]`);
  const opts = await page.locator('#subTypeFilter option').evaluateAll((els) => els.map((e) => ({ v: e.value, t: e.textContent })));
  const middle = opts.slice(1).filter((o) => o.t !== OTHER[cat]).map((o) => o.t);
  const sorted = [...middle].sort((x, y) => x.localeCompare(y, 'sk', { sensitivity: 'base' }));
  const otherOk = !opts.some((o) => o.t === OTHER[cat]) || opts.at(-1).t === OTHER[cat];
  check(
    (await page.locator('#subTypeFilter').isVisible()) && opts[0].v === 'all' && JSON.stringify(middle) === JSON.stringify(sorted) && otherOk,
    `${cat}: ${opts.map((o) => o.t).join(', ')}`,
  );
  const sub = opts[1].v;
  await page.selectOption('#subTypeFilter', sub);
  const n = products.filter((p) => p.category === cat && p.subcategory === sub).length;
  check((await visible()) === n, `${cat} / ${opts[1].t}: ${n} produktov`);
}
await page.click('.tab-btn[data-cat="all"]');
check(!(await page.locator('#subTypeFilter').isVisible()), 'pri „Všetko“ je výber podkategórie skrytý');

// Zoradenie podľa ceny
await page.click('.tab-btn[data-cat="all"]');
await page.selectOption('#sortSelect', 'price-asc');
const prices = await page.locator('.card:visible').evaluateAll((els) => els.slice(0, 20).map((e) => Number(e.dataset.price)));
check(prices.every((p, i) => i === 0 || prices[i - 1] <= p), 'zoradenie od najlacnejšej');
await page.selectOption('#sortSelect', 'discount-desc');

// Porovnávač
await page.locator('.card:visible .compare-check').nth(0).click();
await page.locator('.card:visible .compare-check').nth(1).click();
check(await page.locator('#compareBar').isVisible(), 'lišta porovnania sa zobrazí');
await page.click('#openCompareBtn');
check(await page.locator('#compareModal.open .compare-table').isVisible(), 'tabuľka porovnania sa otvorí');
check((await page.locator('.compare-table a.btn').count()) === 2, 'v tabuľke sú 2 odkazy do obchodu');
await page.click('#closeModalBtn');
await page.click('#clearCompareBtn');

// Affiliate odkazy
const hrefs = await page.locator('.card a.btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
check(hrefs.every((h) => h.startsWith('https://go.dognet.com/?chid=pHNF5Pnw')), 'všetky odkazy idú cez Dognet');
check(errors.length === 0, `bez chýb JavaScriptu ${errors.length ? errors.join('; ') : ''}`);

if (shotsDir) {
  await page.reload({ waitUntil: 'networkidle' }).catch(() => {});
  await page.screenshot({ path: `${shotsDir}/desktop.png` });
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
  await mobile.screenshot({ path: `${shotsDir}/mobile.png` });
}

await browser.close();
console.log(failed ? `\nZlyhalo: ${failed}` : '\nVšetko v poriadku');
process.exit(failed ? 1 : 0);
