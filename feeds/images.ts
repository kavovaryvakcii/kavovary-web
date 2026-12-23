// Obrázky obchodov, ktorých servery nastavujú cookies už pri zobrazení obrázka (localImages v feeds/config.ts):
// stiahnu sa pri builde, zmenšia a nasadia s webom. Prehliadač návštevníka tak server obchodu vôbec nekontaktuje.
// Už stiahnuté obrázky sa berú z predošlého nasadenia. Čo sa nepodarí stiahnuť, ostane bez obrázka (ikona kategórie) –
// pôvodná adresa sa zámerne nepoužije.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Product } from '../src/lib/products.ts';

export const IMAGE_DIR = '/img/p/';
const LOCAL = /^\/img\/p\/[0-9a-f]{16}\.webp$/;
const SIZE = 640;
const PARALLEL = 6;
/** Po toľkých chybách bez jediného úspechu sa ďalšie sťahovanie vzdá (server nás blokuje). */
const GIVE_UP_AFTER = 12;

export const localPath = (source: string): string =>
  `${IMAGE_DIR}${createHash('sha1').update(source).digest('hex').slice(0, 16)}.webp`;

export const shrink = (data: Buffer): Promise<Buffer> =>
  sharp(data).rotate().resize(SIZE, SIZE, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();

export interface ImageStats {
  total: number;
  reused: number;
  downloaded: number;
  failed: number;
  bytes: number;
  error?: string;
}

export interface ImageIo {
  /** Obrázok z predošlého nasadenia (cesta /img/p/…), null = nie je tam */
  previous: (path: string) => Promise<Buffer | null>;
  /** Stiahnutie z obchodu */
  download: (url: string) => Promise<Buffer>;
  save: (path: string, data: Buffer) => void;
}

/** Prepíše images produktov na miestnu cestu (najviac jeden obrázok), alebo na prázdny zoznam. */
export async function localizeImages(products: Product[], io: ImageIo): Promise<ImageStats> {
  const byPath = new Map<string, { source: string | null; products: Product[] }>();
  for (const p of products) {
    const src = p.images[0];
    if (!src) continue;
    const path = LOCAL.test(src) ? src : localPath(src);
    const e = byPath.get(path) ?? { source: null, products: [] };
    if (src !== path) e.source = src;
    e.products.push(p);
    byPath.set(path, e);
  }
  const stats: ImageStats = { total: byPath.size, reused: 0, downloaded: 0, failed: 0, bytes: 0 };
  let sourceErrors = 0;

  const one = async (path: string, source: string | null): Promise<Buffer | null> => {
    const old = await io.previous(path).catch(() => null);
    if (old) {
      stats.reused++;
      return old;
    }
    if (source && (stats.downloaded > 0 || sourceErrors < GIVE_UP_AFTER)) {
      try {
        const data = await shrink(await io.download(source));
        stats.downloaded++;
        return data;
      } catch (e) {
        sourceErrors++;
        stats.error = (e as Error).message.split('\n')[0];
      }
    }
    stats.failed++;
    return null;
  };

  const queue = [...byPath];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const [path, e] = item;
        const data = await one(path, e.source);
        if (data) {
          io.save(path, data);
          stats.bytes += data.length;
        }
        for (const p of e.products) p.images = data ? [path] : [];
      }
    }),
  );
  return stats;
}

/** Skutočné vstupy a výstupy: predošlý web, server obchodu, priečinok public/. */
export function imageIo(siteUrl: string, fetchBinary: (url: string) => Promise<Buffer>): ImageIo {
  const base = siteUrl.replace(/\/$/, '');
  mkdirSync(join('public', IMAGE_DIR), { recursive: true });
  return {
    async previous(path) {
      const r = await fetch(base + path, { signal: AbortSignal.timeout(30_000) });
      if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) return null;
      return Buffer.from(await r.arrayBuffer());
    },
    download: fetchBinary,
    save: (path, data) => writeFileSync(join('public', path), data),
  };
}
