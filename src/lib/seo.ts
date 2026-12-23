// Spoločné pravidlá SEO: titulky, popisy, canonical a rozhodnutie o indexovaní.
// To isté rozhodnutie používa meta robots (stránky) aj sitemap (src/lib/sitemap.ts), takže sa nerozídu.
import { PROD_URL, SITE_NAME } from '../../config/site';

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
/** Výpis (kategória, podkategória, značka, obchod) sa indexuje od tohto počtu produktov. */
export const MIN_LISTING_INDEX = 3;

const SUFFIX = ` | ${SITE_NAME}`;

/** Skráti text na max znakov po celých slovách, s „…“ na konci. */
export function truncate(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:–-]+$/, '')}…`;
}

/**
 * Titulok do 60 znakov: prvý z kandidátov (od najpodrobnejšieho), ktorý sa zmestí aj s „| kavovaryvakcii.sk“.
 * Ak sa nezmestí ani posledný, skráti sa a prípona odpadne, ak by z názvu ostalo príliš málo.
 */
export function seoTitle(candidates: string[]): string {
  const list = candidates.map((c) => c.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const c of list) if (c.length + SUFFIX.length <= TITLE_MAX) return c + SUFFIX;
  const last = list.at(-1) ?? SITE_NAME;
  const room = TITLE_MAX - SUFFIX.length;
  return room >= 30 ? truncate(last, room) + SUFFIX : truncate(last, TITLE_MAX);
}

export const seoDescription = (text: string): string => truncate(text, DESCRIPTION_MAX);

/** Absolútna adresa na ostrej doméne (canonical, og:url, sitemap). */
export function absoluteUrl(path: string): string {
  const clean = path.split(/[?#]/)[0] || '/';
  return PROD_URL + (clean.startsWith('/') ? clean : `/${clean}`);
}

export const listingIndexable = (count: number): boolean => count >= MIN_LISTING_INDEX;

export const maxDiscount = (products: { discount: number }[]): number =>
  products.reduce((m, p) => Math.max(m, p.discount), 0);

/** Kandidáti titulku výpisu: „X v akcii – zľavy až N %“, „X v akcii“, „X“. */
export function listingTitle(name: string, products: { discount: number }[]): string {
  const max = maxDiscount(products);
  return seoTitle([max > 0 ? `${name} v akcii – zľavy až ${max} %` : '', `${name} v akcii`, name]);
}

const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/** Popis výpisu s počtom akcií a najvyššou zľavou. */
export function listingDescription(name: string, products: { discount: number }[], extra = 'zo slovenských e-shopov'): string {
  const n = products.length;
  const max = maxDiscount(products);
  const what = `${n} ${plural(n, 'akciová ponuka', 'akciové ponuky', 'akciových ponúk')}`;
  return seoDescription(`${name}: ${what} ${extra}${max > 0 ? `, zľavy až ${max} %` : ''}. Porovnajte ceny a choďte rovno do obchodu.`);
}
