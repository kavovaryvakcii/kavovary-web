import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanXml, parseFeed } from '../../feeds/parse.ts';

const fixture = (f: string) => readFileSync(new URL(`../fixtures/${f}`, import.meta.url), 'utf-8');

describe('parseFeed – Heureka', () => {
  const r = parseFeed(fixture('heureka.xml'));
  it('nájde položky a vynechá tovar mimo skladu', () => {
    expect(r.items).toBe(2);
    expect(r.inStock).toHaveLength(1);
  });
  it('prečíta polia', () => {
    const p = r.inStock[0];
    expect(p).toMatchObject({
      itemId: '51_200',
      name: 'Kolumbia zrnková káva 200g',
      url: 'https://www.milenialcafe.sk/kolumbia',
      img: 'https://www.milenialcafe.sk/kolumbia.jpg',
      brand: 'Milenial Café',
      category: 'Káva | Zrnková káva',
      ean: '8588000000001',
      sale: 9.9,
      reg: 0,
      currency: '',
      params: { Hmotnosť: '200 g' },
    });
    expect(p.description).toBe('Káva z Kolumbie');
  });
  it('neznáma entita a & nerozbijú XML', () => {
    expect(r.records[1].name).toBe('Vypredaná káva & spol.');
    expect(r.records[1].currency).toBe('EUR');
  });
});

describe('parseFeed – Google', () => {
  const r = parseFeed(fixture('google.xml'));
  it('vynechá out of stock', () => {
    expect(r.items).toBe(3);
    expect(r.inStock.map((x) => x.itemId)).toEqual(['755962', '2']);
  });
  it('prečíta polia s menným priestorom g:', () => {
    expect(r.inStock[0]).toMatchObject({
      name: 'Cafissimo now - farba: rot',
      sale: 29,
      reg: 69,
      currency: 'EUR',
      brand: 'Cafissimo',
      ean: '4061234567890',
      mpn: 'CAF-NOW',
      groupId: '234461',
      category: 'Machines & Brewers > Capsule Machines',
      googleCategory: 'Home & Garden',
    });
  });
  it('mena z atribútu currency', () => {
    expect(r.inStock[1].currency).toBe('CZK');
  });
});

describe('cleanXml', () => {
  it('ošetrí neznáme entity a riadiace znaky, známe nechá', () => {
    expect(cleanXml('a &nbsp; &amp; &#160; \x01b')).toBe('a &amp;nbsp; &amp; &#160; b');
  });
  it('neplatné XML hodí chybu', () => {
    expect(() => parseFeed('<SHOP><SHOPITEM></SHOP>')).toThrow();
  });
});
