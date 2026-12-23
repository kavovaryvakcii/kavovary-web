// Stiahne a spracuje všetky feedy: npm run feeds
//
// Výstupy:
//   src/data/products.live.json, src/data/meta.json  – dáta pre build webu
//   public/data/products.json, public/data/meta.json – nasadia sa s webom, ďalší beh ich použije ako zálohu
//   src/data/archive.live.json, public/data/archive.json – archív skončených akcií (feeds/archive.ts)
//   src/data/stats.live.json, public/data/stats.json – prechody a predaje z Google Tabuľky (feeds/stats.ts)
//   public/img/p/*.webp – zmenšené obrázky obchodov s localImages (feeds/images.ts)
//   public/reports/kategorie.txt, public/reports/feedy.txt – reporty pre majiteľa
//
// Premenné prostredia:
//   SITE_URL         – odkiaľ sa načítajú predošlé dáta (záloha pri zlyhaní feedu)
//   FEEDS_CACHE_DIR  – ak je nastavené, stiahnuté feedy sa ukladajú sem a pri ďalšom behu sa použijú
//                      (na lokálny vývoj a porovnanie s generate.py)
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildShop, categoryReport, unifyBrands, type CategoryStat, type RawProduct } from './build.ts';
import { compareSister, sisterVerdict, type SisterComparison } from './compare-sister.ts';
import { SHOPS } from './config.ts';
import { OVERRIDES } from '../config/overrides.ts';
import { getSub, getTab, SUBCATEGORIES, TABS } from '../config/taxonomy.ts';
import { fetchBinary, fetchFeed } from './fetch.ts';
import { imageIo, localizeImages } from './images.ts';
import { parseFeed, type FeedRecord } from './parse.ts';
import { loadPrevious, previousForShop } from './previous.ts';
import { archiveStats, ARCHIVE_DAYS, loadArchive, updateArchive } from './archive.ts';
import { loadStats } from './stats.ts';
import { STATS_URL } from '../config/site.ts';
import { formatDateTime } from '../src/lib/format.ts';
import type { FeedMeta, Product, ShopMeta } from '../src/lib/products.ts';

/** Ak je produktov menej ako táto časť predošlého behu, nasadenie sa zastaví (pravdepodobne chyba feedu). */
const MIN_SHARE_OF_PREVIOUS = 0.5;

const gha = process.env.GITHUB_ACTIONS === 'true';
const annotate = (level: 'notice' | 'warning' | 'error', title: string, msg: string) => {
  if (gha) console.log(`::${level} title=${title}::${msg.replace(/\n/g, '%0A')}`);
};

async function main() {
  const now = new Date();
  const siteUrl = process.env.SITE_URL || 'https://uat.kavovaryvakcii.sk';
  const cacheDir = process.env.FEEDS_CACHE_DIR;
  const [prev, prevArchive, clickStats] = await Promise.all([loadPrevious(siteUrl), loadArchive(siteUrl), loadStats(STATS_URL, siteUrl)]);
  if (STATS_URL && clickStats.source !== 'live') annotate('warning', 'Štatistika', `Google Tabuľka neodpovedala (${clickStats.error ?? '?'}), použitá ${clickStats.source === 'previous' ? 'predošlá štatistika' : 'žiadna štatistika'}.`);
  if (!prevArchive) annotate('warning', 'Archív', 'Archív skončených akcií sa nepodarilo načítať – začína sa odznova.');

  const stats = new Map<string, CategoryStat>();
  const raw: RawProduct[] = [];
  const reused: Product[] = [];
  const shopsMeta: ShopMeta[] = [];
  const recordsByShop = new Map<string, FeedRecord[]>();
  const failed: string[] = [];
  const usedOverrides = new Set<number>();
  const samples: string[] = [];

  for (const cfg of SHOPS) {
    console.log(`Sťahujem ${cfg.shop}…`);
    const sm: ShopMeta = { shop: cfg.shop, status: cfg.status, ok: false, fetchedAt: null, source: 'failed', items: 0, products: 0 };
    shopsMeta.push(sm);
    try {
      const cacheFile = cacheDir ? join(cacheDir, cfg.shop.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.xml') : null;
      let body: string;
      if (cacheFile && existsSync(cacheFile)) {
        body = readFileSync(cacheFile, 'utf-8');
        console.log(`  z vyrovnávacej pamäte ${cacheFile}`);
      } else {
        const res = await fetchFeed(cfg.urls);
        body = res.body;
        console.log(`  ${res.url} (${res.via}, ${(body.length / 1e6).toFixed(1)} MB)`);
        if (cacheFile) {
          mkdirSync(cacheDir!, { recursive: true });
          writeFileSync(cacheFile, body);
        }
      }
      const parsed = parseFeed(body);
      recordsByShop.set(cfg.shop, parsed.inStock);
      sm.items = parsed.items;
      console.log(`  položiek vo feede: ${parsed.items}, na sklade: ${parsed.inStock.length}`);
      if (cfg.status === 'test') {
        for (const r of parsed.records.slice(0, 2)) samples.push(`===== ${cfg.shop} =====\n${JSON.stringify(r, null, 1)}`);
      }
      const { products, skippedOverLimit } = buildShop(cfg, parsed.inStock, stats, usedOverrides);
      if (skippedOverLimit) annotate('warning', cfg.shop, `Nad limit vynechaných produktov: ${skippedOverLimit}`);
      sm.ok = true;
      sm.source = 'fresh';
      sm.fetchedAt = now.toISOString();
      sm.products = products.length;
      if (cfg.status === 'live') raw.push(...products);
      console.log(`  pridaných: ${products.length}${cfg.status === 'test' ? ' (test – na webe sa nezobrazia)' : ''}`);
    } catch (e) {
      sm.error = (e as Error).message;
      console.log(`  CHYBA: ${sm.error}`);
      const back = cfg.status === 'live' ? previousForShop(prev, cfg.shop, now) : null;
      if (back) {
        // Produkty z predošlej verzie môžu mať podkategóriu, ktorá už neexistuje → „Ostatné“ v záložke.
        reused.push(
          ...back.products.map((p) => {
            if (getSub(p.subcategory)?.tab === p.category) return p;
            const other = getSub(getTab(p.category)!.otherKey)!;
            return { ...p, subcategory: other.key, subcategoryName: other.cardName };
          }),
        );
        sm.source = 'previous';
        sm.fetchedAt = back.fetchedAt;
        sm.products = back.products.length;
        annotate('warning', cfg.shop, `Feed zlyhal, použité dáta z ${back.fetchedAt} (${back.products.length} produktov). ${sm.error}`);
      } else {
        failed.push(cfg.shop);
        annotate('error', cfg.shop, `Feed zlyhal a nie sú ani čerstvé predošlé dáta. ${sm.error}`);
      }
    }
  }

  // Zjednotenie značiek ide cez všetky obchody; produkty prevzaté z predošlého behu už značku majú.
  const products: Product[] = [...unifyBrands(raw), ...reused].sort((a, b) => b.discount - a.discount);

  // Porovnanie sesterských obchodov
  const sisters: SisterComparison[] = [];
  for (const cfg of SHOPS) {
    const a = recordsByShop.get(cfg.shop);
    const b = cfg.compareWith ? recordsByShop.get(cfg.compareWith) : undefined;
    if (cfg.compareWith && a && b) sisters.push(compareSister(cfg.shop, a, cfg.compareWith, b));
  }

  // Obrázky obchodov s cookies: uložiť na náš web (aj pri skončených akciách v archíve)
  const localShops = new Set(SHOPS.filter((c) => c.localImages).map((c) => c.shop));
  const withLocal = [...products, ...Object.values(prevArchive ?? {}).map((e) => e.product)].filter((p) => localShops.has(p.shop));
  const img = await localizeImages(withLocal, imageIo(siteUrl, fetchBinary));
  if (img.failed) annotate(img.failed > img.total / 2 ? 'error' : 'warning', 'Obrázky', `Bez obrázka: ${img.failed} z ${img.total}. ${img.error ?? ''}`);

  const archive = updateArchive(prevArchive, products, now);
  const arch = archiveStats(archive, products);

  const meta: FeedMeta = { generatedAt: now.toISOString(), total: products.length, shops: shopsMeta };
  const time = formatDateTime(now);

  // Reporty
  const feedReport: string[] = [`Aktualizované: ${time}`, '', 'obchod | stav | zdroj | položiek vo feede | produktov na webe | posledné stiahnutie'];
  for (const s of shopsMeta) {
    feedReport.push(
      `${s.shop} | ${s.status} | ${s.source} | ${s.items} | ${s.status === 'live' ? s.products : `${s.products} (test, nezobrazuje sa)`} | ${s.fetchedAt ? formatDateTime(new Date(s.fetchedAt)) : '-'}`,
    );
    if (s.error) feedReport.push(`  chyba: ${s.error.replace(/\n/g, '\n  ')}`);
  }
  feedReport.push(
    '',
    `Spolu na webe: ${products.length}`,
    `Obrázky uložené u nás (${[...localShops].join(', ')}): ${img.total - img.failed} z ${img.total}, z toho nových ${img.downloaded}, spolu ${(img.bytes / 1e6).toFixed(1)} MB${img.failed ? `; chyba: ${img.error ?? 'obrázok nie je v predošlom nasadení'}` : ''}`,
    `Archív: ${arch.ended} skončených akcií (stránka ostáva ${ARCHIVE_DAYS} dní), ${arch.redirects} presmerovaní zo starých adries`,
    `Štatistika: ${STATS_URL ? '' : 'Google Tabuľka nie je nastavená, '}zdroj ${clickStats.source}, produktov s prechodmi ${Object.keys(clickStats.stats.clicks).length}, s predajmi ${Object.keys(clickStats.stats.sales).length}`,
    '',
    '=== PODKATEGÓRIE ===',
  );
  for (const t of TABS) {
    feedReport.push(`${t.name}: ${products.filter((p) => p.category === t.key).length}`);
    for (const n of SUBCATEGORIES.filter((x) => x.tab === t.key)) {
      feedReport.push(`  ${n.label}: ${products.filter((p) => p.subcategory === n.key).length}`);
    }
  }
  const unused = OVERRIDES.filter((o, i) => !usedOverrides.has(i) && SHOPS.some((c) => c.shop === o.shop || o.shop === '*'));
  if (unused.length) {
    feedReport.push('', '=== NEUPLATNENÉ VÝNIMKY (produkt vo feede nie je – výnimku možno zmazať z config/overrides.ts) ===');
    for (const o of unused) feedReport.push(`${o.shop} | ${o.id ? `ID ${o.id}` : o.name ?? `začiatok „${o.namePrefix}“`} | ${o.note ?? ''}`);
  }
  for (const c of sisters) {
    feedReport.push(
      '',
      `=== ${c.shop} × ${c.other} ===`,
      `produktov na sklade: ${c.total}`,
      `spoločných s ${c.other}: ${c.common}`,
      `  s rovnakou cenou aj zľavou: ${c.samePrice}`,
      `  lacnejších v ${c.shop}: ${c.cheaper}`,
      `  drahších v ${c.shop}: ${c.dearer}`,
      `len v ${c.shop}: ${c.onlyHere}`,
      sisterVerdict(c),
      ...(c.examples.length ? ['príklady rozdielov:', ...c.examples.map((x) => '  ' + x)] : []),
    );
  }

  for (const dir of ['src/data', 'public/data', 'public/reports']) mkdirSync(dir, { recursive: true });
  const json = JSON.stringify(products);
  writeFileSync('src/data/products.live.json', json);
  writeFileSync('src/data/meta.json', JSON.stringify(meta, null, 1));
  writeFileSync('public/data/products.json', json);
  writeFileSync('public/data/meta.json', JSON.stringify(meta, null, 1));
  const archiveJson = JSON.stringify(archive);
  writeFileSync('src/data/archive.live.json', archiveJson);
  writeFileSync('public/data/archive.json', archiveJson);
  const statsJson = JSON.stringify(clickStats.stats);
  writeFileSync('src/data/stats.live.json', statsJson);
  writeFileSync('public/data/stats.json', statsJson);
  writeFileSync('public/reports/kategorie.txt', categoryReport(stats.values(), time, failed));
  writeFileSync('public/reports/feedy.txt', feedReport.join('\n') + '\n');
  writeFileSync(
    'public/reports/vzorky.txt',
    'Prvé 2 položky z feedov so status test (na kontrolu, či sa polia čítajú správne)\n\n' +
      (samples.length ? samples.join('\n\n') : '(žiadny obchod v teste)') + '\n',
  );

  console.log('\n' + feedReport.join('\n'));
  annotate(
    'notice',
    'Feedy',
    `Spolu na webe: ${products.length}. ` + shopsMeta.map((s) => `${s.shop}: ${s.products} (${s.source})`).join(', '),
  );
  for (const c of sisters) annotate('notice', `${c.shop} × ${c.other}`, sisterVerdict(c));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Feedy\n\n```\n' + feedReport.join('\n') + '\n```\n');
  }

  // Poistka: ak zrazu ubudne veľa produktov, radšej nenasadiť a nechať na webe predošlú verziu.
  if (prev && prev.meta.total > 0 && products.length < prev.meta.total * MIN_SHARE_OF_PREVIOUS) {
    const msg = `Produktov je ${products.length}, predošlý beh mal ${prev.meta.total}. Menej ako ${MIN_SHARE_OF_PREVIOUS * 100} % – nenasadzujem.`;
    annotate('error', 'Feedy', msg);
    throw new Error(msg);
  }
  if (products.length === 0) throw new Error('Žiadne produkty – nenasadzujem.');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
