import { describe, expect, it } from 'vitest';
import { buildShop, categoryReport, unifyBrands, type CategoryStat } from '../../feeds/build.ts';
import type { FeedRecord } from '../../feeds/parse.ts';

const T = { shop: 'Tchibo.sk' };

const rec = (o: Partial<FeedRecord>): FeedRecord => ({
  name: 'Produkt', url: 'https://shop.sk/p', img: '', brand: '', category: 'Machines & Brewers > Capsule Machines',
  googleCategory: '', sale: 0, reg: 0, currency: 'EUR', itemId: '', ean: '', mpn: '', groupId: '', description: '', params: {}, ...o,
});

describe('buildShop', () => {
  it('zaradí produkt, vypočíta zľavu a uloží priamu adresu', () => {
    const stats = new Map<string, CategoryStat>();
    const { products } = buildShop(T, [rec({ name: 'Cafissimo', url: 'https://go.dognet.com/?chid=x&url=https%3A%2F%2Fshop.sk%2Fp%3Fv%3D1%26utm_source%3Ddognet', sale: 29, reg: 69, itemId: '1', brand: ' Tchibo ' })], stats);
    expect(products[0]).toMatchObject({
      category: 'kavovary', subcategory: 'kapsulovy', subcategoryName: 'Kapsulový kávovar',
      price: 29, oldPrice: 69, discount: 58, brand: 'Tchibo', itemId: '1',
    });
    expect(products[0].url).toBe('https://shop.sk/p?v=1');
    expect(products[0]).not.toHaveProperty('affUrl');
    expect([...stats.values()][0]).toMatchObject({ count: 1, shown: 1 });
    expect([...[...stats.values()][0].targets]).toEqual(['kavovary/kapsulovy']);
  });
  it('vynechá cenu ≤ 4 €, chýbajúci názov alebo odkaz', () => {
    const { products } = buildShop(T, [rec({ reg: 4 }), rec({ reg: 10, name: '' }), rec({ reg: 10, url: '' })], new Map());
    expect(products).toHaveLength(0);
  });
  it('inú menu ako EUR nezobrazí, ale zaznamená v štatistike', () => {
    const stats = new Map<string, CategoryStat>();
    const { products } = buildShop(T, [rec({ reg: 100, currency: 'CZK' })], stats);
    expect(products).toHaveLength(0);
    expect([...stats.values()][0].category).toContain('[mena CZK, nezobrazuje sa]');
  });
  it('predvolená značka obchodu, voliteľne len pre niektoré záložky', () => {
    const cfg = { shop: 'Coffeein.sk', defaultBrand: { name: 'COFFEEIN', tabs: ['kava' as const] } };
    const { products } = buildShop(cfg, [
      rec({ reg: 10, category: 'Čerstvo pražená zrnková káva' }),
      rec({ reg: 10, category: 'Baristické pomôcky' }),
      rec({ reg: 10, category: 'Baristické pomôcky', brand: 'Motta' }),
    ], new Map());
    expect(products.map((p) => p.brand)).toEqual(['COFFEEIN', '', 'Motta']);
  });
  it('id je stabilné podľa ID produktu', () => {
    const a = buildShop(T, [rec({ reg: 10, itemId: '7', name: 'A' })], new Map()).products[0];
    const b = buildShop(T, [rec({ reg: 12, itemId: '7', name: 'B' })], new Map()).products[0];
    expect(a.id).toBe(b.id);
    expect(a.id).toMatch(/^[0-9a-f]{12}$/);
  });
});

describe('unifyBrands', () => {
  it('rôzne zápisy jednej značky = jeden kľúč a názov prvého výskytu; bez značky = Iné', () => {
    const base = buildShop(T, [rec({ reg: 10, brand: "De'Longhi" }), rec({ reg: 10, brand: 'DeLonghi' }), rec({ reg: 10 })], new Map()).products;
    const out = unifyBrands(base);
    expect(out.map((p) => [p.brandKey, p.brandName])).toEqual([
      ['delonghi', "De'Longhi"], ['delonghi', "De'Longhi"], ['ine', 'Iné'],
    ]);
    expect(out[0]).not.toHaveProperty('brand');
  });
});

describe('categoryReport', () => {
  it('rozdelí skryté a zobrazené kategórie', () => {
    const txt = categoryReport([
      { shop: 'A', category: 'X', count: 3, shown: 0, targets: new Set<string>(), samples: ['x'] },
      { shop: 'A', category: 'Y', count: 5, shown: 5, targets: new Set(['kava/kapsuly']), samples: ['y'] },
    ], '22.12.2026 10:00', ['B']);
    expect(txt).toContain('POZOR, tieto feedy sa nepodarilo stiahnuť: B');
    expect(txt).toMatch(/SKRYTÉ[^]*A \| X \| 3 \| x[^]*ZOBRAZENÉ[^]*A \| Y \| 5 \| 5 \| kava\/kapsuly \| y/);
  });
});
