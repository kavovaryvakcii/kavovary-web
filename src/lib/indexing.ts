// Rozhodnutie o indexovaní detailu produktu – používa ho stránka produktu (meta robots, canonical)
// aj sitemap (src/lib/sitemap.ts), takže sa nikdy nerozídu.
import { catalog, isIndexable, type Catalog } from './catalog';
import type { Product } from './products';

/** Ponuka, na ktorú smeruje canonical: pri rovnakom produkte vo viacerých obchodoch tá najlacnejšia. */
export function canonicalProduct(p: Product, c: Catalog = catalog): Product {
  return c.offers(p)[0] ?? p;
}

/** Aktívny detail sa indexuje, ak má vlastný obsah a je sám canonical ponukou. */
export function detailIndexable(p: Product, c: Catalog = catalog): boolean {
  return isIndexable(p) && canonicalProduct(p, c) === p;
}
