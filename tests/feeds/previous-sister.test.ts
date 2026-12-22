import { describe, expect, it } from 'vitest';
import { compareSister, sisterVerdict } from '../../feeds/compare-sister.ts';
import { previousForShop, type Previous } from '../../feeds/previous.ts';
import type { FeedRecord } from '../../feeds/parse.ts';
import type { Product } from '../../src/lib/products.ts';

const now = new Date('2026-12-22T12:00:00Z');
const prev = (hoursAgo: number): Previous => ({
  meta: {
    generatedAt: now.toISOString(),
    total: 2,
    shops: [{ shop: 'A', status: 'live', ok: true, source: 'fresh', items: 1, products: 1,
      fetchedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString() }],
  },
  products: [{ shop: 'A' }, { shop: 'B' }] as Product[],
});

describe('previousForShop', () => {
  it('použije dáta mladšie ako 48 h', () => {
    expect(previousForShop(prev(47), 'A', now)?.products).toHaveLength(1);
  });
  it('staršie ako 48 h nie', () => {
    expect(previousForShop(prev(49), 'A', now)).toBeNull();
  });
  it('bez predošlých dát alebo neznámy obchod', () => {
    expect(previousForShop(null, 'A', now)).toBeNull();
    expect(previousForShop(prev(1), 'C', now)).toBeNull();
  });
});

const r = (name: string, ean: string, sale: number, reg: number) =>
  ({ name, ean, sale, reg, url: 'u' }) as FeedRecord;

describe('compareSister', () => {
  it('spočíta spoločné a rovnaké ceny podľa EAN, inak podľa názvu', () => {
    const c = compareSister(
      'E', [r('A', '1', 0, 10), r('B', '2', 8, 10), r('c  name', '', 0, 5), r('D', '9', 0, 5)],
      'K', [r('A2', '1', 0, 10), r('B', '2', 0, 10), r('C name', '', 0, 5)],
    );
    expect(c).toMatchObject({ total: 4, common: 3, samePrice: 2, cheaper: 1, dearer: 0, onlyHere: 1 });
    expect(sisterVerdict(c)).toContain('PONECHAŤ');
  });
  it('≥ 90 % rovnakých → vyradiť', () => {
    const recs = Array.from({ length: 10 }, (_, i) => r(`P${i}`, String(i), 0, 10));
    expect(sisterVerdict(compareSister('E', recs, 'K', recs))).toContain('VYRADIŤ');
  });
});
