import { afterEach, describe, expect, it, vi } from 'vitest';
import { dropAffUrl } from '../feeds/previous';
import type { Product } from '../src/lib/products';

const p = { id: 'abcdef012345', url: 'https://www.tchibo.sk/p?article_id=1&utm_source=dognet' };
const load = async (value?: string) => {
  vi.resetModules();
  vi.stubEnv('MONETIZATION', value);
  return { link: await import('../src/lib/shop-link'), info: await import('../src/lib/info-pages') };
};
afterEach(() => vi.unstubAllEnvs());

describe('prepínač MONETIZATION', () => {
  it('vypnuté: priama adresa, bez „sponsored“, bez stránky o affiliate', async () => {
    const { link, info } = await load('off');
    expect(link.shopHref(p)).toBe('https://www.tchibo.sk/p?article_id=1');
    expect(link.SHOP_REL).toBe('nofollow');
    expect(info.publicInfoPages.map((x) => x.path)).not.toContain('/affiliate-odkazy/');
  });
  it('zapnuté: Dognet, „sponsored“, stránka o affiliate', async () => {
    const { link, info } = await load('on');
    expect(link.shopHref(p)).toBe('https://go.dognet.com/?chid=pHNF5Pnw&url=https%3A%2F%2Fwww.tchibo.sk%2Fp%3Farticle_id%3D1');
    expect(link.SHOP_REL).toBe('nofollow sponsored');
    expect(info.publicInfoPages.map((x) => x.path)).toContain('/affiliate-odkazy/');
  });
  it('preklep v hodnote provízie nezapne', async () => {
    expect((await load('ON ')).link.monetized).toBe(false);
  });
});

it('staré dáta z predošlého nasadenia: affiliate odkaz sa zahodí', () => {
  const old = { ...p, affUrl: 'https://go.dognet.com/?x' } as unknown as Product;
  expect(dropAffUrl(old)).toEqual({ id: p.id, url: 'https://www.tchibo.sk/p?article_id=1' });
});
