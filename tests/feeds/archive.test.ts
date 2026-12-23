import { describe, expect, it } from 'vitest';
import { archiveStats, updateArchive, type Archive } from '../../feeds/archive';
import { productSlug } from '../../src/lib/slug';
import type { Product } from '../../src/lib/products';

const P = (id: string, name = 'Káva ' + id): Product => ({
  id: id.padEnd(12, '0'), shop: 'Tchibo.sk', name, affUrl: 'https://go.dognet.com/?x', images: [],
  brandKey: 'tchibo', brandName: 'Tchibo', category: 'kava', subcategory: 'kapsuly', subcategoryName: 'Kapsuly',
  price: 10, oldPrice: 12, discount: 17, currency: 'EUR',
});
const day = 86_400_000;
const now = new Date('2026-12-22T12:00:00Z');
const ago = (d: number) => new Date(now.getTime() - d * day).toISOString();
const entry = (p: Product, lastSeen: string, slugs = [productSlug(p)]) => ({ product: p, slug: productSlug(p), lastSeen, slugs });

describe('archív skončených akcií', () => {
  it('prázdny alebo nedostupný archív: len aktuálne produkty', () => {
    const a = updateArchive(null, [P('a1')], now);
    expect(Object.keys(a)).toEqual(['a10000000000']);
    expect(a['a10000000000'].lastSeen).toBe(now.toISOString());
    expect(archiveStats(a, [P('a1')])).toEqual({ ended: 0, redirects: 0 });
  });

  it('zmiznutý produkt ostáva 30 dní, potom vypadne', () => {
    const fresh = P('b1'), d30 = P('b2'), d31 = P('b3');
    const prev: Archive = {
      [fresh.id]: entry(fresh, ago(0)),
      [d30.id]: entry(d30, ago(30)),
      [d31.id]: entry(d31, ago(31)),
    };
    const a = updateArchive(prev, [], now);
    expect(Object.keys(a).sort()).toEqual([fresh.id, d30.id].sort());
    expect(a[d30.id].lastSeen).toBe(ago(30));
    expect(archiveStats(a, [])).toEqual({ ended: 2, redirects: 0 });
  });

  it('vrátený produkt je znova aktívny', () => {
    const p = P('c1');
    const a = updateArchive({ [p.id]: entry(p, ago(10)) }, [p], now);
    expect(a[p.id].lastSeen).toBe(now.toISOString());
    expect(archiveStats(a, [p]).ended).toBe(0);
  });

  it('premenovanie: stará adresa ostane v zozname, aktuálna je posledná', () => {
    const old = P('d1', 'Starý názov');
    const renamed = { ...old, name: 'Nový názov' };
    const a = updateArchive({ [old.id]: entry(old, ago(1)) }, [renamed], now);
    expect(a[old.id].slug).toBe(productSlug(renamed));
    expect(a[old.id].slugs).toEqual([productSlug(old), productSlug(renamed)]);
    expect(archiveStats(a, [renamed]).redirects).toBe(1);
    // ďalší beh bez zmeny adresu nezdvojí
    expect(updateArchive(a, [renamed], now)[old.id].slugs).toHaveLength(2);
  });

  it('produkt zo zálohy obchodu (feed zlyhal) sa nepovažuje za skončený', () => {
    const p = P('e1');
    // run.ts dáva prevzaté produkty do zoznamu aktuálnych
    const a = updateArchive({ [p.id]: entry(p, ago(2)) }, [p], now);
    expect(archiveStats(a, [p]).ended).toBe(0);
  });

  it('changedAt sa mení len pri zmene ceny, pôvodnej ceny alebo názvu', () => {
    const p = P('c1');
    const first = updateArchive(null, [p], new Date(ago(5)));
    expect(first[p.id].changedAt).toBe(ago(5));
    const same = updateArchive(first, [{ ...p }], now);
    expect(same[p.id].changedAt).toBe(ago(5));
    expect(same[p.id].lastSeen).toBe(now.toISOString());
    const cheaper = updateArchive(first, [{ ...p, price: 9 }], now);
    expect(cheaper[p.id].changedAt).toBe(now.toISOString());
    const renamed = updateArchive(first, [{ ...p, name: 'Iný názov' }], now);
    expect(renamed[p.id].changedAt).toBe(now.toISOString());
    // starší archív bez changedAt: začne sa počítať od teraz
    const legacy = updateArchive({ [p.id]: entry(p, ago(1)) }, [p], now);
    expect(legacy[p.id].changedAt).toBe(now.toISOString());
  });
});
