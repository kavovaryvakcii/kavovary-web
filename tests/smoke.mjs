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
// Výpis: za skupinu variantov (farby, hmotnosti) jedna karta
const listingCount = (list) => new Set(list.map((p) => (p.groupId ? `${p.shop}|${p.groupId}` : p.id))).size;
const total = listingCount(products);
check((await page.locator('.card').count()) === total, `počet kariet = ${total} (${products.length} produktov)`);
check((await page.locator('#resultsCount').textContent()) === `Zobrazených akcií: ${total}`, 'text „Zobrazených akcií“');
check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, 'UAT stránka má noindex');

// Záložka Káva
await page.click('.tab-btn[data-cat="kava"]');
const kava = listingCount(products.filter((p) => p.category === 'kava'));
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

// Podstránky (fáza 5A)
const base = url.replace(/\/$/, '');
const goto = async (path) => (await page.goto(base + path, { waitUntil: 'domcontentloaded' }))?.status();
const cardsOn = () => page.locator('.card').count();

check((await goto('/kava/')) === 200, 'stránka /kava/ existuje');
check((await cardsOn()) === listingCount(products.filter((p) => p.category === 'kava')), `/kava/: ${await cardsOn()} kariet`);
check((await page.locator('.chip-links .chip').count()) > 0, '/kava/ má odkazy na podkategórie');
check((await page.locator('.tab-btn').count()) === 0, 'na stránke kategórie nie sú záložky');
const kapsuly = products.filter((p) => p.subcategory === 'kapsuly');
check((await goto('/kava/kapsuly/')) === 200 && (await cardsOn()) === listingCount(kapsuly), `/kava/kapsuly/: ${kapsuly.length} produktov`);
await page.fill('#searchInput', 'espresso');
check((await visible()) < (await cardsOn()), 'hľadanie filtruje aj na stránke podkategórie');
check((await goto('/znacky/')) === 200 && (await page.locator('.index-list li').count()) > 5, 'zoznam značiek');
check((await goto('/znacky/tchibo/')) === 200 && (await page.locator('.tab-btn').count()) > 1, 'stránka značky Tchibo so záložkami');
check((await goto('/obchody/coffeein/')) === 200 && (await cardsOn()) > 0, 'stránka obchodu Coffeein');
check((await goto('/kavovary/pakove/klarstein/')) === 200, 'kombinácia typ + značka');
check((await goto('/neexistuje/')) === 404, 'neexistujúca stránka vráti 404');

// Detail produktu
await goto('/kava/');
const detailHref = await page.locator('.card .product-title a').first().getAttribute('href');
check((await goto(detailHref)) === 200, `detail ${detailHref}`);
check((await page.locator('h1.detail-title').count()) === 1, 'detail má nadpis');
check((await page.locator('.breadcrumbs a').count()) >= 3, 'detail má omrvinky');
check(((await page.locator('a.detail-btn').getAttribute('href')) ?? '').startsWith('https://go.dognet.com/?chid=pHNF5Pnw'), 'tlačidlo do obchodu cez Dognet');
check((await page.locator('a.detail-btn').getAttribute('rel')) === 'nofollow sponsored', 'tlačidlo má rel="nofollow sponsored"');
const grouped = products.find((p) => p.groupId && products.some((q) => q !== p && q.shop === p.shop && q.groupId === p.groupId));
if (grouped) {
  await goto('/kava/zrnkova-a-mleta/');
  const card = page.locator('.card', { has: page.locator('.card-tag', { hasText: 'variant' }) }).first();
  check((await card.count()) === 1, 'karta so štítkom variantov');
  await goto(await card.locator('.product-title a').getAttribute('href'));
  check((await page.locator('.variant-list li').count()) > 0, 'detail ukazuje ďalšie varianty');
}
check(errors.length === 0, `podstránky bez chýb JavaScriptu ${errors.join('; ')}`);

if (shotsDir) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await goto('/kava/');
  await page.screenshot({ path: `${shotsDir}/kategoria.png` });
  await goto(detailHref);
  await page.screenshot({ path: `${shotsDir}/detail.png`, fullPage: true });
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(base + detailHref, { waitUntil: 'domcontentloaded' });
  await m.screenshot({ path: `${shotsDir}/detail-mobil.png`, fullPage: true });
  await page.goto(url, { waitUntil: 'domcontentloaded' });

  await page.reload({ waitUntil: 'networkidle' }).catch(() => {});
  await page.screenshot({ path: `${shotsDir}/desktop.png` });
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
  await mobile.screenshot({ path: `${shotsDir}/mobile.png` });
}

await browser.close();
console.log(failed ? `\nZlyhalo: ${failed}` : '\nVšetko v poriadku');
process.exit(failed ? 1 : 0);
