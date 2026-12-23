import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { localizeImages, localPath, shrink, type ImageIo } from '../../feeds/images';
import type { Product } from '../../src/lib/products';

const P = (...images: string[]) => ({ images }) as Product;
const url = (n: number) => `https://www.tchibo.sk/img/${n}/1919/image.jpeg`;
const jpeg = await sharp({ create: { width: 1919, height: 1000, channels: 3, background: '#844' } }).jpeg().toBuffer();

function io(over: Partial<ImageIo> = {}) {
  const saved = new Map<string, Buffer>();
  const downloads: string[] = [];
  return {
    saved,
    downloads,
    previous: async () => null,
    download: async (u: string) => (downloads.push(u), jpeg),
    save: (p: string, d: Buffer) => void saved.set(p, d),
    ...over,
  };
}

describe('obrázky uložené na našom webe', () => {
  it('zmenší na 640 px a prevedie do WebP', async () => {
    expect(await sharp(await shrink(jpeg)).metadata()).toMatchObject({ format: 'webp', width: 640 });
  });

  it('nový obrázok stiahne raz, aj keď ho má viac produktov, a prepíše adresu', async () => {
    const a = P(url(1), url(9)), b = P(url(1)), none = P();
    const x = io();
    const s = await localizeImages([a, b, none], x);
    expect(a.images).toEqual([localPath(url(1))]);
    expect(b.images).toEqual(a.images);
    expect(none.images).toEqual([]);
    expect(x.downloads).toEqual([url(1)]);
    expect([...x.saved.keys()]).toEqual(a.images);
    expect(s).toMatchObject({ total: 1, downloaded: 1, reused: 0, failed: 0 });
  });

  it('obrázok z predošlého nasadenia sa nesťahuje znova (ani pri archíve s miestnou cestou)', async () => {
    const fresh = P(url(1)), archived = P(localPath(url(2)));
    const x = io({ previous: async () => Buffer.from('webp') });
    expect(await localizeImages([fresh, archived], x)).toMatchObject({ reused: 2, downloaded: 0 });
    expect(x.downloads).toEqual([]);
    expect(archived.images).toEqual([localPath(url(2))]);
  });

  it('pri zlyhaní ostane produkt bez obrázka, nikdy nie s pôvodnou adresou', async () => {
    const list = Array.from({ length: 100 }, (_, i) => P(url(i)));
    let tries = 0;
    const s = await localizeImages(list, io({ download: async () => { tries++; throw new Error('HTTP 403'); } }));
    expect(list.every((p) => p.images.length === 0)).toBe(true);
    expect(s).toMatchObject({ failed: 100, error: 'HTTP 403' });
    expect(tries).toBeLessThan(20); // blokovaný server sa neskúša donekonečna
  });

  it('odpoveď, ktorá nie je obrázok, sa neuloží', async () => {
    const p = P(url(1)), x = io({ download: async () => Buffer.from('<html>') });
    await localizeImages([p], x);
    expect([p.images, x.saved.size]).toEqual([[], 0]);
  });
});
