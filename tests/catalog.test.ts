import { describe, expect, it } from 'vitest';
import { Catalog, isIndexable, matchKey, productSlug, shopSlug } from '../src/lib/catalog';
import type { Product } from '../src/lib/products';

let n = 0;
const P = (o: Partial<Product>): Product => ({
  id: (++n).toString(16).padStart(12, 'a'), shop: 'Tchibo.sk', name: 'Produkt', affUrl: 'https://go.dognet.com/?x', images: [],
  brandKey: 'tchibo', brandName: 'Tchibo', category: 'kava', subcategory: 'kapsuly', subcategoryName: 'Kapsuly',
  price: 10, oldPrice: 10, discount: 0, currency: 'EUR', ...o,
});

describe('adresy', () => {
  it('slug bez diakritiky, najviac 60 znakov z názvu, obchod a 6 znakov ID', () => {
    const p = P({ id: 'abcdef123456', name: 'Kávovar Ďalší – „Super“ ' + 'x'.repeat(80), shop: '4Home.sk' });
    const s = productSlug(p);
    expect(s).toMatch(/^kavovar-dalsi-super-x+-4home-abcdef$/);
    expect(s.length).toBeLessThanOrEqual(60 + '-4home-abcdef'.length);
  });
  it('slug sa nemení so zmenou ceny', () => {
    const a = P({ id: 'ffffff000000', name: 'A' });
    const changed: Product = { ...a, price: 99 };
    expect(productSlug(changed)).toBe(productSlug(a));
  });
  it('skratka obchodu', () => {
    expect(shopSlug('MilenialCafe.sk')).toBe('milenialcafe');
    expect(shopSlug('Electronic-star.sk')).toBe('electronic-star');
  });
});

describe('Kde kúpiť', () => {
  it('párovanie podľa EAN, inak značka + MPN; podľa názvu nie', () => {
    expect(matchKey({ ean: '0040 6123 4567 890', brandKey: 'x' })).toBe('ean:4061234567890');
    expect(matchKey({ ean: '', mpn: 'ECAM 22', brandKey: 'delonghi' })).toBe('mpn:delonghi:ecam 22');
    expect(matchKey({ mpn: 'X', brandKey: 'ine' })).toBeNull();
    expect(matchKey({ brandKey: 'x' })).toBeNull();
  });
  it('ponuky zoradené od najlacnejšej, z každého obchodu jedna', () => {
    const a = P({ shop: 'A.sk', ean: '1234567890123', price: 20 });
    const b = P({ shop: 'B.sk', ean: '1234567890123', price: 15 });
    const b2 = P({ shop: 'B.sk', ean: '1234567890123', price: 17 });
    const c = P({ shop: 'C.sk', name: 'Produkt', price: 5 });
    const cat = new Catalog([a, b, b2, c]);
    expect(cat.offers(a).map((o) => o.price)).toEqual([15, 20]);
    expect(cat.offers(c)).toEqual([c]);
    expect(cat.listing([a]).at(0)?.shopCount).toBe(2);
  });
});

describe('varianty', () => {
  it('výpis: jedna karta za skupinu (najväčšia zľava), počet ďalších variantov', () => {
    const v1 = P({ groupId: 'g', discount: 10, price: 9 });
    const v2 = P({ groupId: 'g', discount: 30, price: 7 });
    const v3 = P({ groupId: 'g', discount: 30, price: 6 });
    const other = P({ discount: 20 });
    const cat = new Catalog([v1, v2, v3, other]);
    const items = cat.listing(cat.products);
    expect(items.map((i) => [i.product, i.moreVariants])).toEqual([[v3, 2], [other, 0]]);
    expect(cat.variants(v1).map((v) => v.price)).toEqual([6, 7]);
  });
  it('rovnaké groupId v inom obchode nie je variant', () => {
    const a = P({ groupId: 'g' });
    const b = P({ groupId: 'g', shop: 'Iny.sk' });
    expect(new Catalog([a, b]).variants(a)).toEqual([]);
  });
});

describe('stránky', () => {
  it('podkategórie abecedne, „Ostatné“ na konci, prázdne vynechané', () => {
    const cat = new Catalog([
      P({ subcategory: 'zrnkova-a-mleta' }), P({ subcategory: 'kava-ostatne' }), P({ subcategory: 'degustacne-sady' }),
    ]);
    expect(cat.subs(cat.tabs()[0]).map((s) => s.label)).toEqual(['Degustačné sady', 'Zrnková a mletá káva', 'Ostatná káva']);
  });
  it('indexovať len s popisom ≥ 200 znakov alebo parametrami', () => {
    expect(isIndexable(P({ description: 'x'.repeat(199) }))).toBe(false);
    expect(isIndexable(P({ description: 'x'.repeat(200) }))).toBe(true);
    expect(isIndexable(P({ params: { Hmotnosť: '1 kg' } }))).toBe(true);
  });
});
