// Archív skončených akcií: produkt, ktorý z feedu zmizol, má ešte ARCHIVE_DAYS dní stránku
// „Akcia skončila“ (namiesto chyby 404). Staré adresy premenovaných produktov presmerujú na novú.
import type { Product } from '../src/lib/products.ts';
import { dropAffUrl } from './previous.ts';
import { productSlug } from '../src/lib/slug.ts';

export const ARCHIVE_DAYS = 30;

export interface ArchiveEntry {
  /** Posledný známy stav produktu */
  product: Product;
  /** Aktuálna adresa (slug) */
  slug: string;
  /** Kedy bol produkt naposledy vo feede (ISO) */
  lastSeen: string;
  /** Všetky adresy, ktoré produkt doteraz mal (vrátane aktuálnej) */
  slugs: string[];
  /** Kedy sa naposledy zmenil obsah stránky: cena, pôvodná cena alebo názov (ISO) – lastmod v sitemap */
  changedAt?: string;
}

/** Zmenil sa obsah, ktorý vidí návštevník aj vyhľadávač? */
const contentChanged = (a: Product, b: Product): boolean =>
  a.price !== b.price || a.oldPrice !== b.oldPrice || a.name !== b.name;

export type Archive = Record<string, ArchiveEntry>;

/**
 * Nový stav archívu: aktuálne produkty s lastSeen = now, chýbajúce sa ponechajú ARCHIVE_DAYS dní.
 * Produkty prevzaté zo zálohy (feed obchodu zlyhal) patria medzi aktuálne – volajúci ich dá do `current`.
 */
export function updateArchive(prev: Archive | null, current: Product[], now: Date): Archive {
  const next: Archive = {};
  const nowIso = now.toISOString();
  for (const p of current) {
    const slug = productSlug(p);
    const old = prev?.[p.id];
    const slugs = old ? [...old.slugs.filter((s) => s !== slug), slug] : [slug];
    const changedAt = old && !contentChanged(old.product, p) ? (old.changedAt ?? nowIso) : nowIso;
    next[p.id] = { product: p, slug, lastSeen: nowIso, slugs, changedAt };
  }
  const limit = now.getTime() - ARCHIVE_DAYS * 86_400_000;
  for (const [id, e] of Object.entries(prev ?? {})) {
    if (next[id]) continue;
    if (new Date(e.lastSeen).getTime() >= limit) next[id] = e;
  }
  return next;
}

/** Počty pre súhrn behu. */
export function archiveStats(a: Archive, current: Product[]): { ended: number; redirects: number } {
  const ids = new Set(current.map((p) => p.id));
  let ended = 0;
  let redirects = 0;
  for (const [id, e] of Object.entries(a)) {
    if (!ids.has(id)) ended++;
    redirects += e.slugs.length - 1;
  }
  return { ended, redirects };
}

export async function loadArchive(siteUrl: string, log: (m: string) => void = console.log): Promise<Archive | null> {
  const url = `${siteUrl.replace(/\/$/, '')}/data/archive.json`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const archive = (await r.json()) as Archive;
    for (const e of Object.values(archive)) e.product = dropAffUrl(e.product);
    return archive;
  } catch (e) {
    log(`Archív nie je k dispozícii (${(e as Error).message}) – začínam s prázdnym.`);
    return null;
  }
}
