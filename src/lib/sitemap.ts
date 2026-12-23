// Zoznam indexovaných stránok pre sitemap. Rozhodnutia sú tie isté ako pri meta robots:
// výpisy listingIndexable (src/lib/seo.ts), detaily detailIndexable (src/lib/indexing.ts).
import { catalog, productUrl, MIN_SUB_BRAND } from './catalog';
import { changedAtOf } from './archive';
import { detailIndexable } from './indexing';
import { listingIndexable, absoluteUrl } from './seo';
import { publicInfoPages } from './info-pages';
import { updatedAt, type Product } from './products';

export interface SitemapEntry {
  url: string;
  lastmod: Date;
}

/** Najviac adries v jednom súbore (limit Google je 50 000). */
export const SITEMAP_CHUNK = 45_000;

const changed = (p: Product): Date => changedAtOf(p.id) ?? new Date(updatedAt);
const latest = (list: Product[]): Date =>
  list.reduce((m, p) => (changed(p) > m ? changed(p) : m), new Date(0));

export function sitemapEntries(): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  const add = (path: string, products: Product[]) => out.push({ url: absoluteUrl(path), lastmod: latest(products) });

  add('/', catalog.products);
  for (const tab of catalog.tabs()) {
    const inTab = catalog.byTab(tab.key);
    if (listingIndexable(inTab.length)) add(`/${tab.slug}/`, inTab);
    for (const sub of catalog.subs(tab)) {
      const inSub = catalog.bySub(sub.key);
      if (listingIndexable(inSub.length)) add(`/${tab.slug}/${sub.slug}/`, inSub);
      for (const b of catalog.brands(inSub)) {
        if (b.key === 'ine' || b.count < MIN_SUB_BRAND) continue;
        const list = inSub.filter((p) => p.brandKey === b.key);
        if (listingIndexable(list.length)) add(`/${tab.slug}/${sub.slug}/${b.slug}/`, list);
      }
    }
  }
  const brands = catalog.brands().filter((b) => b.key !== 'ine');
  add('/znacky/', catalog.products);
  for (const b of brands) {
    const list = catalog.products.filter((p) => p.brandKey === b.key);
    if (listingIndexable(list.length)) add(`/znacky/${b.slug}/`, list);
  }
  add('/obchody/', catalog.products);
  for (const s of catalog.shops()) {
    const list = catalog.products.filter((p) => p.shop === s.name);
    if (listingIndexable(list.length)) add(`/obchody/${s.slug}/`, list);
  }
  for (const p of catalog.products) if (detailIndexable(p)) add(productUrl(p), [p]);
  for (const i of publicInfoPages) out.push({ url: absoluteUrl(i.path), lastmod: new Date(i.updated) });
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function urlsetXml(entries: SitemapEntry[]): string {
  const rows = entries.map((e) => `<url><loc>${esc(e.url)}</loc><lastmod>${e.lastmod.toISOString()}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}

export function indexXml(files: { url: string; lastmod: Date }[]): string {
  const rows = files.map((f) => `<sitemap><loc>${esc(f.url)}</loc><lastmod>${f.lastmod.toISOString()}</lastmod></sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</sitemapindex>\n`;
}
