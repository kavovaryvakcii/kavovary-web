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

// Značky abecedne, „Iné“ na konci (panel so zaškrtávacími políčkami)
await page.click('#brandToggle');
check(await page.locator('#brandPanel').isVisible(), 'panel značiek sa otvorí');
const brandOpts = await page.locator('#brandList .brand-option').evaluateAll((els) =>
  els.map((e) => ({ key: e.querySelector('input').value, name: e.querySelector('span').textContent, count: Number(e.querySelector('.brand-count').textContent) })));
const brandNames = brandOpts.map((o) => o.name);
const withoutOther = brandNames.filter((n) => n !== 'Iné');
const expected = [...withoutOther].sort((a, b) => a.localeCompare(b, 'sk', { sensitivity: 'base' }));
check(JSON.stringify(withoutOther) === JSON.stringify(expected), `značky abecedne: ${brandNames.slice(0, 4).join(', ')}…`);
check(!brandNames.includes('Iné') || brandNames.at(-1) === 'Iné', '„Iné“ je posledné');

// Filter značky: jedna, potom dve naraz; počty pri značkách sedia s výpisom
const [b1, b2] = brandOpts.filter((o) => o.key !== 'ine');
await page.check(`#brandList input[value="${b1.key}"]`);
check((await visible()) === b1.count, `filter značky „${b1.name}“ ukáže ${b1.count}`);
check(await page.locator('#brandPageLink').isVisible() && (await page.locator('#brandPageLink a').getAttribute('href')) === `/znacky/${b1.key}/`, `odkaz „Všetky akcie ${b1.name} →“`);
await page.check(`#brandList input[value="${b2.key}"]`);
check((await visible()) === b1.count + b2.count, `dve značky naraz ukážu ${b1.count + b2.count}`);
check(page.url().includes(`znacka=${b1.key},${b2.key}`) && page.url().includes('kategoria=kava'), `adresa obsahuje stav filtra (${new URL(page.url()).search})`);
check((await page.locator('#brandToggle').textContent()).includes('Značky (2)'), 'tlačidlo ukazuje počet vybraných značiek');
check(!(await page.locator('#brandPageLink').isVisible()), 'pri dvoch značkách odkaz na stránku značky nie je');
await page.keyboard.press('Escape');
check(!(await page.locator('#brandPanel').isVisible()), 'Esc zatvorí panel značiek');
await page.click('#brandToggle');
await page.click('#brandClear');
await page.click('#brandDone');
check((await visible()) === kava && !page.url().includes('znacka='), 'zrušenie výberu vráti všetky značky');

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
const compared = await page.locator('.compare-table a.btn').evaluateAll((els) => els.map((e) => ({ href: e.href, rel: e.rel })));
const cardLink = await page.locator('.card .btn-shop').first().evaluate((e) => e.rel);
check(compared.length === 2 && compared.every((l) => l.rel === cardLink), 'v tabuľke sú 2 odkazy do obchodu s rovnakým rel ako karta');
await page.click('#closeModalBtn');
await page.click('#clearCompareBtn');

// Odkazy do obchodu podľa MONETIZATION (config/site.ts); skúška so zapnutými: build aj tento test s MONETIZATION=on
const monetized = process.env.MONETIZATION === 'on';
const shopRel = monetized ? 'nofollow sponsored' : 'nofollow';
const okShopLink = (h) => monetized ? h.startsWith('https://go.dognet.com/?chid=pHNF5Pnw') : products.some((p) => new URL(h).hostname.endsWith(p.shop.toLowerCase()));
const hrefs = await page.locator('.card a.btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
check(hrefs.every(okShopLink), `všetky odkazy idú ${monetized ? 'cez Dognet' : 'priamo do obchodu'}`);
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
check((await page.locator('h1', { hasText: 'Stránka neexistuje' }).count()) === 1, 'vlastná stránka 404');

// Detail produktu
await goto('/kava/');
const detailHref = await page.locator('.card .product-title a').first().getAttribute('href');
check((await goto(detailHref)) === 200, `detail ${detailHref}`);
check((await page.locator('h1.detail-title').count()) === 1, 'detail má nadpis');
check((await page.locator('.breadcrumbs a').count()) >= 3, 'detail má omrvinky');
check(okShopLink((await page.locator('a.detail-btn').getAttribute('href')) ?? ''), 'tlačidlo do obchodu má správnu adresu');
check((await page.locator('a.detail-btn').getAttribute('rel')) === shopRel, `tlačidlo má rel="${shopRel}"`);
const grouped = products.find((p) => p.groupId && products.some((q) => q !== p && q.shop === p.shop && q.groupId === p.groupId));
if (grouped) {
  await goto('/kava/zrnkova-a-mleta/');
  const card = page.locator('.card', { has: page.locator('.card-tag', { hasText: 'variant' }) }).first();
  check((await card.count()) === 1, 'karta so štítkom variantov');
  await goto(await card.locator('.product-title a').getAttribute('href'));
  check((await page.locator('.variant-list li').count()) > 0, 'detail ukazuje ďalšie varianty');
}
// Hľadanie v celom webe (Pagefind)
const sample = products.find((p) => p.subcategory === 'kapsuly') ?? products[0];
const term = sample.name.split(/\s+/).filter((w) => w.length > 4).slice(0, 2).join(' ');
await goto(`/hladat/?q=${encodeURIComponent(term)}`);
await page.waitForSelector('.pagefind-ui__result', { timeout: 10_000 }).catch(() => {});
const hits = await page.locator('.pagefind-ui__result').count();
check(hits > 0, `hľadanie „${term}“ nájde ${hits} výsledkov`);
const hitHref = await page.locator('.pagefind-ui__result-link').first().getAttribute('href').catch(() => null);
check(!!hitHref && hitHref.startsWith('/produkt/') && (await goto(hitHref)) === 200, `výsledok vedie na detail ${hitHref}`);
check((await page.locator('a.header-search').count()) === 1, 'odkaz Hľadať v hlavičke');

// Archív: skončené akcie a presmerovania (ak nejaké sú)
const archive = await (await fetch(base + '/data/archive.json')).json().catch(() => ({}));
const activeIds = new Set(products.map((p) => p.id));
const endedEntry = Object.entries(archive).find(([id]) => !activeIds.has(id))?.[1];
if (endedEntry) {
  check((await goto(`/produkt/${endedEntry.slug}/`)) === 200, `skončená akcia ${endedEntry.slug}`);
  check((await page.locator('.ended-bar').count()) === 1, 'pruh „Akcia skončila“');
  check((await page.locator('a.detail-btn').count()) === 0, 'skončená akcia nemá tlačidlo do obchodu');
} else console.log('--  v archíve nie je skončená akcia, kontrola preskočená');
const renamed = Object.values(archive).find((e) => e.slugs.length > 1);
if (renamed) {
  await goto(`/produkt/${renamed.slugs[0]}/`);
  await page.waitForURL((u) => !u.pathname.includes(renamed.slugs[0]), { timeout: 5000 }).catch(() => {});
  check(new URL(page.url()).pathname === `/produkt/${renamed.slug}/`, `stará adresa presmeruje na ${renamed.slug}`);
} else console.log('--  v archíve nie je premenovaný produkt, kontrola preskočená');

// Štatistika prechodov (5C): len ak je web zostavený s adresou Google Apps Scriptu
await page.goto(url, { waitUntil: 'domcontentloaded' });
const statsUrl = await page.locator('body').getAttribute('data-stats-url');
if (statsUrl) {
  const beacons = [];
  await page.route(statsUrl + '*', (r) => {
    if (r.request().method() === 'POST') beacons.push(JSON.parse(r.request().postData() ?? '{}'));
    return r.fulfill({ status: 200, body: 'ok' });
  });
  const btn = page.locator('.card a.btn').first();
  const pid = await btn.getAttribute('data-pid');
  await btn.click({ modifiers: ['ControlOrMeta'] }); // nová karta, stránka ostane
  await btn.click({ modifiers: ['ControlOrMeta'] }); // druhý klik sa nepočíta
  await page.waitForTimeout(500);
  check(beacons.length === 1 && beacons[0].id === pid && beacons[0].type === 'click', `prechod odoslaný raz (${beacons.length}×, ${pid})`);
  check(typeof beacons[0]?.price === 'number' && beacons[0]?.page?.endsWith('/') && !!beacons[0]?.category, 'prechod obsahuje cenu, stránku a kategóriu');
  const statsFile = new URL('../src/data/stats.live.json', import.meta.url);
  const stats = existsSync(statsFile) ? JSON.parse(readFileSync(statsFile)) : { clicks: {} };
  const hot = Object.entries(stats.clicks).find(([, n]) => n >= 3);
  if (hot) {
    const p = products.find((x) => x.id === hot[0]);
    const card = page.locator(`.card[data-id="${hot[0]}"]`);
    check((await card.locator('.card-tag-hot').textContent())?.includes(`${hot[1]}×`), `karta ukazuje ${hot[1]} prechodov`);
    await card.locator('.product-title a').click();
    check((await page.locator('.activity').textContent())?.includes(`${hot[1]} prechodov`), 'detail ukazuje počet prechodov');
  }
  const low = Object.entries(stats.clicks).find(([, n]) => n < 3);
  if (low) check((await page.goto(url).then(() => page.locator(`.card[data-id="${low[0]}"] .card-tag-hot`).count())) === 0, 'menej ako 3 prechody sa nezobrazujú');
  // Hodnotenia (5D)
  const rated = Object.entries(stats.ratings ?? {}).find(([, r]) => r.reviews?.length);
  if (rated) {
    const [key, r] = rated;
    // rovnaký kľúč ako src/lib/stats.ts ratingKey: EAN (8–14 číslic), inak ID
    const rk = (x) => {
      const ean = (x.ean ?? '').replace(/\D/g, '').replace(/^0+/, '');
      return ean.length >= 8 && ean.length <= 14 ? `ean:${ean}` : x.id;
    };
    const p = products.find((x) => rk(x) === key);
    if (p) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const card = page.locator(`.card[data-id="${p.id}"]`);
      if (await card.count()) check((await card.locator('.card-rating').count()) === 1, 'karta ukazuje hviezdičky');
      await page.goto(base + (await card.locator('.product-title a').getAttribute('href').catch(() => null) ?? '/'), { waitUntil: 'domcontentloaded' });
      check((await page.locator('.rating-summary').textContent())?.includes(`(${r.count} `), `detail ukazuje ${r.count} hodnotení`);
      check((await page.locator('.review-list li').count()) === r.reviews.length, 'detail ukazuje schválené texty');
      check((await page.locator('.rating-note').textContent())?.includes('nie sú overené nákupom'), 'poznámka o neoverených hodnoteniach');
    }
  }
  // Odoslanie hodnotenia z detailu
  const ratingBeacons = [];
  await page.route(statsUrl + '*', (r) => {
    if (r.request().method() === 'POST') ratingBeacons.push(JSON.parse(r.request().postData() ?? '{}'));
    return r.fulfill({ status: 200, body: 'ok' });
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.goto(base + (await page.locator('.card .product-title a').nth(3).getAttribute('href')), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.click('.rating-form button[type=submit]');
  check((await page.locator('.rating-status').textContent())?.includes('Vyberte'), 'bez hviezdičiek sa neodošle');
  await page.click('label[for="star-4"]');
  await page.fill('#rating-text', 'Skúšobné hodnotenie');
  await page.click('.rating-form button[type=submit]');
  await page.waitForTimeout(500);
  const rb = ratingBeacons.find((b) => b.type === 'rating');
  check(rb?.stars === 4 && rb?.text === 'Skúšobné hodnotenie' && /^[0-9a-f]{12}$/.test(rb?.id) && !!rb?.key && rb?.website === '', 'hodnotenie odoslané so správnymi údajmi');
  check(await page.locator('.rating-done').isVisible(), 'poďakovanie po odoslaní');
  await page.reload({ waitUntil: 'domcontentloaded' });
  check(!(await page.locator('.rating-form').isVisible()) && (await page.locator('.rating-done').isVisible()), 'druhé hodnotenie toho istého produktu sa neponúkne');
  if (shotsDir) await page.screenshot({ path: `${shotsDir}/hodnotenie.png`, fullPage: true });
} else console.log('--  web nemá adresu štatistiky, kontrola prechodov preskočená');

check(errors.length === 0, `podstránky bez chýb JavaScriptu ${errors.join('; ')}`);

// ---- Rozloženie a vôňa (fáza 6) ----
{
  const fullCards = (pg) => pg.evaluate(() => [...document.querySelectorAll('.card')].filter((c) => {
    const r = c.getBoundingClientRect();
    return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
  }).length);
  for (const [name, vp, minCards, maxHeader] of [['desktop', { width: 1366, height: 768 }, 4, 160], ['mobil', { width: 390, height: 844 }, 1, 200]]) {
    const pg = await browser.newPage({ viewport: vp });
    await pg.goto(url, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(300);
    const header = await pg.locator('header.site-header').evaluate((e) => e.getBoundingClientRect().height);
    check(header <= maxHeader, `${name}: hlavička ${Math.round(header)} px (najviac ${maxHeader})`);
    const n = await fullCards(pg);
    check(n >= minCards, `${name}: ${n} celých kariet po otvorení (aspoň ${minCards})`);
    const row = await pg.locator('.card').first().evaluate((c) => {
      const p = c.querySelector('.price-new').getBoundingClientRect();
      const b = c.querySelector('.btn-shop').getBoundingClientRect();
      // Klikateľná plocha presahuje rámček (33 px) nad aj pod ním na 44 px
      const hit = (y) => !!document.elementFromPoint(b.left + b.width / 2, y)?.closest('.btn-shop');
      return { same: b.top < p.bottom && b.bottom > p.top, h: b.height, area: hit(b.top - 5) && hit(b.bottom + 5), text: c.querySelector('.btn-shop').textContent.trim() };
    });
    check(row.same && Math.abs(row.h - 33) <= 2 && row.area && row.text === 'Do obchodu →', `${name}: „Do obchodu →“ vedľa ceny, rámček ${Math.round(row.h)} px, klikateľná plocha 44 px`);
    if (name === 'mobil') {
      const second = await pg.locator('.card').nth(1).evaluate((c) => c.getBoundingClientRect().top < innerHeight);
      check(second, 'mobil: vidno aj začiatok druhej karty');
    }
    await pg.mouse.wheel(0, 2000);
    await pg.waitForTimeout(400);
    const sticky = await pg.evaluate(() => {
      const t = document.querySelector('#categoryTabs').getBoundingClientRect();
      const s = document.querySelector('#searchInput').getBoundingClientRect();
      const title = document.querySelector('.site-title').getBoundingClientRect();
      return { tabs: t.top, search: s.top, titleBottom: title.bottom };
    });
    check(sticky.tabs >= 0 && sticky.tabs <= 60 && sticky.search >= 0 && sticky.search <= 110 && sticky.titleBottom <= 0,
      `${name}: po posunutí ostanú hore záložky a hľadanie, vôňa a názov sú skryté`);
    if (name === 'mobil') {
      const tabs = await pg.locator('#categoryTabs').evaluate((e) => {
        const tops = new Set([...e.children].map((c) => Math.round(c.getBoundingClientRect().top)));
        return { rows: tops.size, scroll: e.scrollWidth > e.clientWidth };
      });
      check(tabs.rows === 1 && tabs.scroll, 'mobil: záložky v jednom riadku s vodorovným posunom');
    }
    await pg.close();
  }
  const rm = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  await rm.goto(url, { waitUntil: 'domcontentloaded' });
  const anim = await rm.locator('.aroma-rise').first().evaluate((e) => getComputedStyle(e).animationName);
  check(anim === 'none', 'vôňa stojí pri „obmedziť pohyb“');
  await rm.close();
  const curves = await page.goto(base + '/', { waitUntil: 'domcontentloaded' }).then(() => page.locator('header .aroma path').count());
  check(curves >= 5, `vôňa v hlavičke (${curves} kriviek), para odstránená`);
  check((await page.locator('.steam').count()) === 0, 'para (.steam) už nie je');
  const demo = await page.goto(base + '/ukazka-vona/');
  check(demo?.status() === 404, '/ukazka-vona/ už neexistuje (vybraná vôňa A)');
  const detail = await page.goto(base + detailHref, { waitUntil: 'domcontentloaded' });
  check(detail?.ok() && (await page.locator('header.site-header .controls').count()) === 0, 'detail má hlavičku bez ovládania');
}

// ---- SEO (fáza 8): UAT skrytý, canonical, JSON-LD, text kategórie ----
{
  const pg = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const robotsTxt = await (await pg.goto(`${base}/robots.txt`)).text();
  check(robotsTxt.includes('Disallow: /') && !robotsTxt.includes('Allow: /'), 'UAT: robots.txt zakazuje všetko');
  const sm = await pg.goto(`${base}/sitemap-index.xml`);
  check(sm?.status() === 404, 'UAT: sitemap sa negeneruje');
  for (const path of ['/', '/kava/', detailHref]) {
    await pg.goto(base + path, { waitUntil: 'domcontentloaded' });
    const info = await pg.evaluate(() => ({
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content'),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      title: document.title,
      og: document.querySelector('meta[property="og:title"]')?.getAttribute('content'),
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)),
    }));
    const types = info.ld.flatMap((d) => (Array.isArray(d) ? d : [d])).map((d) => d['@type']);
    const expectTypes = path === '/' ? ['WebSite', 'Organization', 'ItemList'] : path === '/kava/' ? ['BreadcrumbList', 'ItemList'] : ['BreadcrumbList', 'Product'];
    check(info.robots === 'noindex, nofollow' && info.canonical === `https://kavovaryvakcii.sk${path}` && info.title.length <= 60 && info.og === info.title && expectTypes.every((t) => types.includes(t)),
      `${path}: noindex na UAT, canonical na ostrú doménu, titulok ${info.title.length} znakov, JSON-LD ${types.join(', ')}`);
    if (path === detailHref) {
      const prod = info.ld.find((d) => d['@type'] === 'Product');
      const offer = prod.offers;
      check((offer.priceCurrency === 'EUR') && !JSON.stringify(prod).includes('aggregateRating'), 'detail: Product s cenou v EUR, bez hodnotení v JSON-LD');
    }
  }
  // Text kategórie: zbalený na 2 riadky, „Viac“ ho rozbalí
  await pg.goto(`${base}/kava/`, { waitUntil: 'domcontentloaded' });
  const lineH = await pg.locator('.cat-text-body').evaluate((e) => parseFloat(getComputedStyle(e).lineHeight));
  const h1 = await pg.locator('.cat-text-body').evaluate((e) => e.getBoundingClientRect().height);
  check(h1 <= lineH * 2 + 2 && (await pg.locator('.cat-text-more').isVisible()), `text kategórie zbalený na 2 riadky (${Math.round(h1)} px)`);
  await pg.click('.cat-text-more');
  const h2 = await pg.locator('.cat-text-body').evaluate((e) => e.getBoundingClientRect().height);
  check(h2 > h1 * 2 && (await pg.locator('.cat-text-more').textContent()) === 'Menej', `„Viac“ rozbalí celý text (${Math.round(h2)} px)`);
  // Prvé obrázky sa načítajú prednostne
  const prio = await pg.locator('.card-img').evaluateAll((els) => els.slice(0, 6).map((e) => e.getAttribute('fetchpriority')));
  check(prio.slice(0, 4).every((p) => p === 'high') && prio[4] === null, 'prvé 4 obrázky majú fetchpriority=high');
  await pg.close();
}

// ---- Právne stránky, pätička, vypnutá inzercia (fáza 9) ----
{
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const links = await page.locator('.footer-links a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check(links.length === (monetized ? 7 : 6) && links.includes('/affiliate-odkazy/') === monetized && links.at(-1) === '/spatna-vazba/' && !links.includes('/inzercia/'), `pätička: ${links.join(' ')}`);
  check((await page.locator('footer .email a').getAttribute('href')) === 'mailto:info@kavovaryvakcii.sk', 'e-mail v pätičke je klikateľný');
  check(!(await (await fetch(base + '/kontakt/')).text()).includes('info@kavovaryvakcii.sk'), 'v HTML stránky Kontakt nie je adresa čitateľná pre zberače');
  check((await page.locator('script[src*="cloudflareinsights"]').count()) === 0, 'UAT sa v Cloudflare nemeria');
  check((await page.locator('.ad, [data-sponsored]').count()) === 0, 'vypnutá reklama sa nevykreslí');
  for (const path of [...links, '/inzercia/']) {
    check((await goto(path)) === 200 && (await page.locator('.info-page h1').count()) === 1, `${path} vráti 200`);
    await page.setViewportSize({ width: 390, height: 844 });
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} sa na mobile neposúva do strany`);
    if (shotsDir) await page.screenshot({ path: `${shotsDir}/info${path.replaceAll('/', '-')}mobil.png`, fullPage: true });
    await page.setViewportSize({ width: 1366, height: 768 });
    if (shotsDir) await page.screenshot({ path: `${shotsDir}/info${path.replaceAll('/', '-')}pc.png`, fullPage: true });
  }
  check((await goto('/affiliate-odkazy/')) === (monetized ? 200 : 404), `/affiliate-odkazy/ ${monetized ? 'existuje' : 'neexistuje'}`);
  await goto('/podmienky-pouzivania/');
  check((await page.locator('#hodnotenia').count()) === 1, 'podmienky majú časť o hodnoteniach');
}

// ---- Spätná väzba (fáza 9): okno z pätičky, odoslanie, samostatná stránka ----
if (statsUrl) {
  for (const [name, viewport] of [['pc', { width: 1366, height: 768 }], ['mobil', { width: 390, height: 844 }]]) {
    const pg = await browser.newPage({ viewport });
    const sent = [];
    await pg.route(statsUrl + '*', (r) => {
      sent.push(JSON.parse(r.request().postData() ?? '{}'));
      return r.fulfill({ status: 200, body: 'ok' });
    });
    await pg.goto(base + '/kontakt/', { waitUntil: 'domcontentloaded' });
    check(!(await pg.locator('#feedbackDialog').isVisible()), `${name}: okno spätnej väzby nevyskočí samo`);
    await pg.click('[data-feedback-open]');
    check(await pg.locator('#feedbackDialog').isVisible(), `${name}: „Ohodnoťte stránku“ otvorí okno`);
    if (shotsDir) await pg.screenshot({ path: `${shotsDir}/spatna-vazba-${name}.png` });
    await pg.click('.feedback-form button[type=submit]');
    check((await pg.locator('.feedback-form .feedback-status').textContent()).includes('Vyberte'), `${name}: bez hviezdičiek sa neodošle`);
    await pg.locator('#fb-star-5').focus();
    await pg.keyboard.press('ArrowRight'); // hviezdičky ovládané klávesnicou: 5 → 4
    await pg.fill('#fb-email', 'zle');
    await pg.click('.feedback-form button[type=submit]');
    check((await pg.locator('.feedback-form .feedback-status').textContent()).includes('e-mail') && sent.length === 0, `${name}: zlý e-mail sa neodošle`);
    await pg.fill('#fb-email', 'test@example.com');
    await pg.fill('#fb-text', 'Skúška');
    await pg.click('.feedback-form button[type=submit]');
    await pg.locator('.feedback-done').waitFor({ state: 'visible', timeout: 6000 });
    const f = sent[0];
    check(sent.length === 1 && f.type === 'feedback' && f.stars === 4 && f.text === 'Skúška' && f.email === 'test@example.com' && f.website === '' && f.ms >= 3000 && f.width === viewport.width && f.page.endsWith('/kontakt/'), `${name}: odoslané správne údaje`);
    await pg.keyboard.press('Escape');
    check(!(await pg.locator('#feedbackDialog').isVisible()), `${name}: Esc okno zavrie`);
    await pg.goto(base + '/spatna-vazba/', { waitUntil: 'domcontentloaded' });
    check((await pg.locator('.feedback-form').count()) === 1 && (await pg.locator('.feedback-form').isVisible()), `${name}: /spatna-vazba/ má formulár`);
    await pg.close();
  }
}

// ---- Odznak: zľava a úspora v dvoch bublinách ----
{
  const withSave = page.locator('.card:has(.badge-saved)').first();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const b = await withSave.evaluate((c) => ({ pct: c.querySelector('.badge').textContent, eur: c.querySelector('.badge-saved').textContent, w: getComputedStyle(c.querySelector('.badge-saved')).fontWeight }));
  check(/^−\d+ %$/.test(b.pct) && /^−[\d,]+ €$/.test(b.eur) && b.w === '400', `odznak v dvoch bublinách: ${b.pct} | ${b.eur}`);
}

// ---- Filter v adrese, panel značiek, porovnávač cez podstránky (fáza 7) ----
{
  const pg = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const jsErr = [];
  pg.on('pageerror', (e) => jsErr.push(e.message));
  const vis = () => pg.locator('.card:visible').count();
  // Obnovenie filtra z adresy
  const kavaBrands = [...new Set(products.filter((p) => p.category === 'kava' && p.brandKey !== 'ine').map((p) => p.brandKey))].slice(0, 2);
  await pg.goto(`${base}/?kategoria=kava&znacka=${kavaBrands.join(',')}&cena=150&zoradit=cena-vzostupne`, { waitUntil: 'domcontentloaded' });
  const expectedN = listingCount(products.filter((p) => p.category === 'kava' && kavaBrands.includes(p.brandKey) && p.price <= 150));
  const pr = await pg.locator('.card:visible').evaluateAll((els) => els.map((e) => Number(e.dataset.price)));
  check(
    (await pg.locator('.tab-btn.active').getAttribute('data-cat')) === 'kava' && (await vis()) === expectedN && pr.every((p, i) => p <= 150 && (i === 0 || pr[i - 1] <= p)) &&
      (await pg.inputValue('#priceFilter')) === '150' && (await pg.inputValue('#sortSelect')) === 'price-asc',
    `filter sa obnoví z adresy (${expectedN} produktov, do 150 €, od najlacnejšej)`,
  );
  // Neznáme hodnoty v adrese nič nepokazia
  await pg.goto(`${base}/?kategoria=neexistuje&znacka=xyz&cena=7&zoradit=nahodne`, { waitUntil: 'domcontentloaded' });
  check((await vis()) === listingCount(products), 'neznáme hodnoty v adrese sa ignorujú');
  // Späť z detailu obnoví filter
  await pg.goto(`${base}/?kategoria=kava`, { waitUntil: 'domcontentloaded' });
  await pg.fill('#searchInput', 'tchibo');
  const nSearch = await vis();
  await pg.locator('.card:visible .product-title a').first().click();
  await pg.waitForLoadState('domcontentloaded');
  await pg.goBack({ waitUntil: 'domcontentloaded' });
  check((await pg.inputValue('#searchInput')) === 'tchibo' && (await vis()) === nSearch && pg.url().includes('q=tchibo'), `„Späť“ z detailu obnoví filter (${nSearch} produktov)`);
  // Hľadanie v paneli značiek (pri viac ako 10 značkách)
  await pg.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await pg.click('#brandToggle');
  const nBrands = await pg.locator('#brandList .brand-option').count();
  if (nBrands > 10) {
    const target = brandOptsName(await pg.locator('#brandList .brand-option span:first-of-type').allTextContents());
    await pg.fill('#brandSearch', target.slice(0, 4));
    const shown = await pg.locator('#brandList .brand-option:visible span:first-of-type').allTextContents();
    check(shown.length > 0 && shown.length < nBrands && shown.includes(target), `hľadanie značky „${target.slice(0, 4)}“ zúži zoznam na ${shown.length} z ${nBrands}`);
  } else check(!(await pg.locator('#brandSearch').isVisible()), `pri ${nBrands} značkách nie je pole na hľadanie značky`);
  await pg.keyboard.press('Escape');

  // Porovnávač cez podstránky: /kava/ → /kavovary/ → detail
  await pg.goto(`${base}/kava/`, { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => sessionStorage.clear());
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.locator('.card:visible .compare-check').first().click();
  await pg.goto(`${base}/kavovary/`, { waitUntil: 'domcontentloaded' });
  check((await pg.locator('#compareBarText').textContent()) === 'Vybrané: 1 / 3', 'výber z /kava/ ostane na /kavovary/');
  await pg.locator('.card:visible .compare-check').first().click();
  const detailCard = pg.locator('.card:visible').nth(1);
  const detailId = await detailCard.getAttribute('data-id');
  await detailCard.locator('.product-title a').click();
  await pg.waitForLoadState('domcontentloaded');
  await pg.click('#detailCompare');
  check((await pg.locator('#compareBarText').textContent()) === 'Vybrané: 3 / 3' && (await pg.locator('#detailCompare').textContent()) === '✓ V porovnaní', 'tretí produkt pridaný z detailu');
  await pg.click('#openCompareBtn');
  const cols = await pg.locator('.compare-table tr').first().locator('td').count();
  const badges = await pg.locator('.compare-table tr').nth(4).locator('td').allTextContents();
  check(badges.some((t) => / · −/.test(t)), `porovnávač spojí odznak: ${badges.find((t) => / · −/.test(t))}`);
  const links = await pg.locator('.compare-table a.btn').evaluateAll((els) => els.map((e) => ({ href: e.href, rel: e.rel, pid: e.dataset.pid })));
  check(cols === 3 && links.length === 3 && links.every((l) => okShopLink(l.href) && l.rel === shopRel && l.pid) && links.some((l) => l.pid === detailId),
    'tabuľka má 3 produkty z 3 stránok s odkazmi a údajmi pre štatistiku');
  await pg.click('#closeModalBtn');
  const other = pg.locator('.card:visible .compare-check:not(.selected)').first();
  await other.click();
  check((await pg.locator('#compareBarText').textContent()) === 'Vybrané: 3 / 3' && (await pg.locator('#compareMsg').textContent()).includes('Najviac 3'), 'štvrtý produkt sa nepridá, ukáže sa hláška');
  await pg.click('#clearCompareBtn');
  check(!(await pg.locator('#compareBar').isVisible()) && (await pg.evaluate(() => sessionStorage.getItem('kvv-porovnanie'))) === '[]', 'Zrušiť vyprázdni výber');
  check(jsErr.length === 0, `fáza 7 bez chýb JavaScriptu ${jsErr.join('; ')}`);
  await pg.close();

  // Mobil: panel značiek sa zmestí na obrazovku
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mob.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await mob.click('#brandToggle');
  const box = await mob.locator('#brandPanel').boundingBox();
  check(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `mobil: panel značiek sa zmestí (${Math.round(box?.width ?? 0)}×${Math.round(box?.height ?? 0)} px)`);
  await mob.close();
}
function brandOptsName(names) {
  return names.find((n) => n.length >= 5 && n !== 'Iné') ?? names[0];
}

if (shotsDir) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await goto('/kava/');
  await page.screenshot({ path: `${shotsDir}/kategoria.png` });
  await goto(detailHref);
  await page.screenshot({ path: `${shotsDir}/detail.png`, fullPage: true });
  await goto(`/hladat/?q=${encodeURIComponent(term)}`);
  await page.waitForSelector('.pagefind-ui__result', { timeout: 10_000 }).catch(() => {});
  await page.screenshot({ path: `${shotsDir}/hladat.png` });
  if (endedEntry) {
    await goto(`/produkt/${endedEntry.slug}/`);
    await page.screenshot({ path: `${shotsDir}/skoncena.png` });
  }
  await goto('/neexistuje/');
  await page.screenshot({ path: `${shotsDir}/404.png` });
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
