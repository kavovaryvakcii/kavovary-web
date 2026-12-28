// Dáta z predošlého nasadenia. Keď feed obchodu zlyhá, použijú sa jeho produkty
// z predošlého behu – ale len ak nie sú staršie ako MAX_AGE_HOURS.
import { directUrl } from './normalize.ts';
import type { FeedMeta, Product } from '../src/lib/products.ts';

export const MAX_AGE_HOURS = 48;

export interface Previous {
  meta: FeedMeta;
  products: Product[];
}

/** Dáta nasadené pred režimom merania mali pri produkte aj hotový affiliate odkaz (affUrl) – do nového webu nepatrí. */
export function dropAffUrl(p: Product): Product {
  const { affUrl: _, ...rest } = p as Product & { affUrl?: string };
  return { ...rest, url: directUrl(rest.url) };
}

export async function loadPrevious(siteUrl: string, log: (m: string) => void = console.log): Promise<Previous | null> {
  const base = siteUrl.replace(/\/$/, '');
  try {
    const [m, p] = await Promise.all(
      ['meta.json', 'products.json'].map(async (f) => {
        const r = await fetch(`${base}/data/${f}`, { signal: AbortSignal.timeout(60_000) });
        if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
        return r.json();
      }),
    );
    return { meta: m as FeedMeta, products: (p as Product[]).map(dropAffUrl) };
  } catch (e) {
    log(`Predošlé dáta nie sú k dispozícii (${(e as Error).message}) – pokračujem bez nich.`);
    return null;
  }
}

/** Produkty obchodu z predošlého behu, ak sú dosť čerstvé; inak null. */
export function previousForShop(
  prev: Previous | null,
  shop: string,
  now: Date,
): { products: Product[]; fetchedAt: string } | null {
  const sm = prev?.meta.shops.find((s) => s.shop === shop);
  if (!prev || !sm?.fetchedAt) return null;
  const ageH = (now.getTime() - new Date(sm.fetchedAt).getTime()) / 3_600_000;
  if (!(ageH <= MAX_AGE_HOURS)) return null;
  return { products: prev.products.filter((p) => p.shop === shop), fetchedAt: sm.fetchedAt };
}
