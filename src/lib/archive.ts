// Archív skončených akcií pre build webu (vytvára ho npm run feeds, feeds/archive.ts).
import type { Archive } from '../../feeds/archive.ts';
import { products, type Product } from './products';
import { productSlug } from './slug';

const live = import.meta.glob<{ default: Archive }>('../data/archive.live.json', { eager: true });
const archive: Archive = Object.values(live)[0]?.default ?? {};

export interface EndedProduct {
  product: Product;
  slug: string;
  lastSeen: Date;
}

const activeIds = new Set(products.map((p) => p.id));
const activeSlugs = new Set(products.map((p) => productSlug(p)));

/** Produkty, ktoré z feedu zmizli pred najviac 30 dňami – stránka „Akcia skončila“. */
export const ended: EndedProduct[] = Object.entries(archive)
  .filter(([id, e]) => !activeIds.has(id) && !activeSlugs.has(e.slug))
  .map(([, e]) => ({ product: e.product, slug: e.slug, lastSeen: new Date(e.lastSeen) }));

/** Staré adresy premenovaných produktov → aktuálna adresa. */
export const redirects: { from: string; to: string }[] = (() => {
  const taken = new Set([...activeSlugs, ...ended.map((e) => e.slug)]);
  const currentSlug = new Map(products.map((p) => [p.id, productSlug(p)]));
  const out: { from: string; to: string }[] = [];
  for (const [id, e] of Object.entries(archive)) {
    const to = currentSlug.get(id) ?? e.slug;
    for (const from of e.slugs) {
      if (from === to || taken.has(from)) continue;
      taken.add(from);
      out.push({ from, to });
    }
  }
  return out;
})();

/** Čas poslednej zmeny obsahu produktu (cena, pôvodná cena, názov) – lastmod v sitemap. */
export function changedAtOf(id: string): Date | null {
  const c = archive[id]?.changedAt;
  return c ? new Date(c) : null;
}
