// Z prečítaných záznamov feedu urobí produkty pre web a štatistiku kategórií
// (port hlavnej slučky generate.py).
import { createHash } from 'node:crypto';
import { categorize } from './categorize.ts';
import { MIN_PRICE, SHOP_LIMIT, type ShopConfig } from './config.ts';
import { makeBrandResolver } from './brands.ts';
import { computePrices, DOGNET_CHID, makeAffLink } from './normalize.ts';
import { DOGNET_SUBID_PARAM } from '../config/site.ts';
import type { FeedRecord } from './parse.ts';
import type { Product } from '../src/lib/products.ts';
import { getSub } from '../config/taxonomy.ts';

export interface CategoryStat {
  shop: string;
  category: string; // kategória z feedu, prípadne s poznámkou o mene
  count: number; // na sklade
  shown: number;
  /** Podkategórie, do ktorých produkty z tejto kategórie išli (napr. "kava/kapsuly") */
  targets: Set<string>;
  samples: string[];
}

/** Produkt bez zjednotenej značky – tú doplní unifyBrands nad všetkými obchodmi. */
export type RawProduct = Omit<Product, 'brandKey' | 'brandName'> & { brand: string };

export function productId(shop: string, r: Pick<FeedRecord, 'itemId' | 'name' | 'url'>): string {
  const key = r.itemId ? `${shop}|id|${r.itemId}` : `${shop}|${r.name}|${r.url}`;
  return createHash('sha1').update(key).digest('hex').slice(0, 12);
}

export function buildShop(
  cfg: Pick<ShopConfig, 'shop' | 'googleFallback' | 'defaultBrand'>,
  records: FeedRecord[],
  stats: Map<string, CategoryStat>,
  usedOverrides: Set<number> = new Set(),
): { products: RawProduct[]; skippedOverLimit: number } {
  const shop = cfg.shop;
  const products: RawProduct[] = [];
  let skippedOverLimit = 0;
  for (const r of records) {
    const { price, oldPrice, discount } = computePrices(r.sale, r.reg);
    if (!r.name || !r.url || price <= MIN_PRICE) continue;

    let catLabel = r.category || '(bez kategórie)';
    let placed: ReturnType<typeof categorize> = null;
    if (r.currency && r.currency !== 'EUR') {
      catLabel += ` [mena ${r.currency}, nezobrazuje sa]`;
    } else {
      placed = categorize(
        { shop, path: r.category, name: r.name, itemId: r.itemId, googleCategory: r.googleCategory, googleFallback: cfg.googleFallback },
        (i) => usedOverrides.add(i),
      );
    }

    const key = `${shop}\u0000${catLabel}`;
    let st = stats.get(key);
    if (!st) {
      st = { shop, category: catLabel, count: 0, shown: 0, targets: new Set(), samples: [] };
      stats.set(key, st);
    }
    st.count++;
    if (st.samples.length < 4) st.samples.push(r.name.slice(0, 70));
    if (!placed) continue;
    st.shown++;
    st.targets.add(`${placed.tab}/${placed.sub}`);

    if (products.length >= SHOP_LIMIT) {
      skippedOverLimit++;
      continue;
    }
    const id = productId(shop, r);
    products.push({
      id,
      shop,
      name: r.name,
      // sub-ID = ID produktu, aby sa predaj v Dognete dal priradiť produktu (config/site.ts)
      affUrl: makeAffLink(r.url, DOGNET_CHID, { param: DOGNET_SUBID_PARAM, value: id }),
      url: r.url,
      images: r.img ? [r.img] : [],
      brand: r.brand.trim() || defaultBrand(cfg, placed.tab),
      category: placed.tab,
      subcategory: placed.sub,
      subcategoryName: getSub(placed.sub)!.cardName,
      price,
      oldPrice,
      discount,
      currency: 'EUR',
      itemId: r.itemId || undefined,
      ean: r.ean || undefined,
      mpn: r.mpn || undefined,
      groupId: r.groupId || undefined,
      feedCategory: r.category || undefined,
      description: r.description || undefined,
      params: Object.keys(r.params).length ? r.params : undefined,
    });
  }
  return { products, skippedOverLimit };
}

function defaultBrand(cfg: Pick<ShopConfig, 'defaultBrand'>, tab: string): string {
  const d = cfg.defaultBrand;
  return d && (!d.tabs || d.tabs.includes(tab as never)) ? d.name : '';
}

/** Zjednotenie značiek naprieč obchodmi (De'Longhi / DeLonghi / De Longhi = jedna značka). */
export function unifyBrands(raw: RawProduct[]): Product[] {
  const resolve = makeBrandResolver();
  return raw.map(({ brand, ...p }) => {
    const b = resolve(brand);
    return { ...p, brandKey: b.key, brandName: b.name };
  });
}

/** Report kategórií v rovnakom formáte ako public/kategorie.txt z generate.py. */
export function categoryReport(stats: Iterable<CategoryStat>, time: string, failed: string[]): string {
  const sorted = [...stats].sort((a, b) => (a.shop < b.shop ? -1 : a.shop > b.shop ? 1 : b.count - a.count));
  const out: string[] = [`Aktualizované: ${time}`];
  if (failed.length) out.push('POZOR, tieto feedy sa nepodarilo stiahnuť: ' + failed.join(', '));
  out.push('', '=== SKRYTÉ KATEGÓRIE (nie sú v config/category-map.ts, na webe sa nezobrazujú) ===');
  out.push('obchod | kategória | počet na sklade | ukážky');
  const listed = new Map<string, number>();
  for (const s of sorted) {
    if (s.shown > 0) continue;
    const n = (listed.get(s.shop) ?? 0) + 1;
    listed.set(s.shop, n);
    if (n <= 400) out.push(`${s.shop} | ${s.category} | ${s.count} | ${s.samples.join(' ; ')}`);
    else if (n === 401) out.push(`${s.shop} | ... ďalšie kategórie vynechané (najviac 400 na obchod) | | `);
  }
  out.push('', '=== ZOBRAZENÉ KATEGÓRIE ===');
  out.push('obchod | kategória | počet na sklade | zobrazených | zaradenie | ukážky');
  for (const s of sorted) {
    if (s.shown > 0) out.push(`${s.shop} | ${s.category} | ${s.count} | ${s.shown} | ${[...s.targets].join(', ')} | ${s.samples.join(' ; ')}`);
  }
  return out.join('\n') + '\n';
}
