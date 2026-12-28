import { describe, expect, it } from 'vitest';
import sample from './fixtures/products.sample.json';
import { byDiscount, type Product } from '../src/lib/products';

const products = sample as Product[];

describe('testovacie dáta', () => {
  it('každý produkt má povinné polia a priamu adresu v obchode', () => {
    for (const p of products) {
      expect(p.name).toBeTruthy();
      expect(p.shop).toBeTruthy();
      expect(p.price).toBeGreaterThan(0);
      expect(new URL(p.url).hostname.endsWith(p.shop.toLowerCase())).toBe(true);
      expect(p).not.toHaveProperty('affUrl');
    }
  });

  it('byDiscount radí zostupne a nemení pôvodné pole', () => {
    const sorted = byDiscount(products);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i - 1].discount).toBeGreaterThanOrEqual(sorted[i].discount);
    }
    expect(sorted).not.toBe(products);
  });
});
