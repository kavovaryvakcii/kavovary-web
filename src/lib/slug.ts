// Adresy produktov – bez závislostí od Astro, používa ich web aj skript feedov.
import { slugify } from './format.ts';
import type { Product } from './products.ts';

export const shopSlug = (shop: string): string => slugify(shop.replace(/\.(sk|cz|com|eu)$/i, ''));

/** Adresa detailu: názov (najviac 60 znakov) + obchod + 6 znakov z ID (ID sa nemení so zmenou ceny ani názvu). */
export function productSlug(p: Pick<Product, 'name' | 'shop' | 'id'>): string {
  const name = slugify(p.name).slice(0, 60).replace(/-+$/, '') || 'produkt';
  return `${name}-${shopSlug(p.shop)}-${p.id.slice(0, 6)}`;
}

export const productUrl = (p: Pick<Product, 'name' | 'shop' | 'id'>) => `/produkt/${productSlug(p)}/`;
