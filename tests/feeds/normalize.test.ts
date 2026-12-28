import { describe, expect, it } from 'vitest';
import { brandKey, computePrices, currencyFromText, directUrl, makeAffLink, parsePrice, plainText, roundHalfEven } from '../../feeds/normalize.ts';

describe('parsePrice', () => {
  it.each([
    ['29.00 EUR', 29],
    ['1 299,90 €', 1299.9],
    ['9,90', 9.9],
    ['', 0],
    ['zadarmo', 0],
    ['1.234.5', 0],
  ])('%s → %s', (inp, out) => expect(parsePrice(inp)).toBe(out));
});

describe('computePrices', () => {
  it('akcia: zľava zaokrúhlená ako v Pythone', () => {
    expect(computePrices(29, 69)).toEqual({ price: 29, oldPrice: 69, discount: 58 });
  });
  it('bez akcie: pôvodná cena = cena, zľava 0', () => {
    expect(computePrices(0, 50)).toEqual({ price: 50, oldPrice: 50, discount: 0 });
    expect(computePrices(50, 40)).toEqual({ price: 50, oldPrice: 50, discount: 0 });
  });
  it('round half even', () => {
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    expect(computePrices(37.5, 50).discount).toBe(25);
    expect(computePrices(5, 40).discount).toBe(88); // 87.5 → 88
  });
});

describe('makeAffLink', () => {
  it('zabalí odkaz do Dognetu (kódovanie ako Python quote)', () => {
    expect(makeAffLink("https://www.tchibo.sk/p?a=1&b=(x)'")).toBe(
      'https://go.dognet.com/?chid=pHNF5Pnw&url=https%3A%2F%2Fwww.tchibo.sk%2Fp%3Fa%3D1%26b%3D%28x%29%27',
    );
  });
  it('Dognet odkaz nechá tak', () => {
    expect(makeAffLink('https://go.dognet.com/?chid=x&url=y')).toBe('https://go.dognet.com/?chid=x&url=y');
  });
  it('odstráni cudzí tracking Tradedoubler', () => {
    expect(makeAffLink('https://clk.tradedoubler.com/click?p=1&url=https%3A%2F%2Fshop.sk%2Fa')).toBe(
      'https://go.dognet.com/?chid=pHNF5Pnw&url=https%3A%2F%2Fshop.sk%2Fa',
    );
  });
});

describe('directUrl', () => {
  it.each([
    ['https://www.tchibo.sk/p?article_id=1', 'https://www.tchibo.sk/p?article_id=1'],
    ['https://shop.sk/p?variantId=8&utm_source=x&UTM_medium=y&gclid=z#popis', 'https://shop.sk/p?variantId=8#popis'],
    ['https://shop.sk/p?utm_source=x', 'https://shop.sk/p'],
    ["https://shop.sk/p?q=a+b&n=(x)'&a_aid=1", "https://shop.sk/p?q=a+b&n=(x)'"],
    ['https://go.dognet.com/?chid=x&url=https%3A%2F%2Fshop.sk%2Fa%3Fb%3D1%26a_bid%3D2', 'https://shop.sk/a?b=1'],
    ['https://clk.tradedoubler.com/click?p=1&url=https%3A%2F%2Fshop.sk%2Fa', 'https://shop.sk/a'],
    ['nie je adresa', 'nie je adresa'],
  ])('%s → %s', (inp, out) => expect(directUrl(inp)).toBe(out));
});

describe('ostatné', () => {
  it('brandKey zjednotí De’Longhi', () => {
    expect(brandKey("De'Longhi")).toBe('delonghi');
    expect(brandKey('De Longhi')).toBe('delonghi');
    expect(brandKey('Café Ölé')).toBe('cafeole');
  });
  it('currencyFromText', () => {
    expect(currencyFromText('1999 Kč')).toBe('CZK');
    expect(currencyFromText('29 €')).toBe('EUR');
    expect(currencyFromText('29')).toBe('');
  });
  it('plainText skráti dlhý text na slove', () => {
    const t = plainText('<p>' + 'slovo '.repeat(300) + '</p>', 50);
    expect(t.length).toBeLessThanOrEqual(51);
    expect(t.endsWith('slovo…')).toBe(true);
  });
});
