import { describe, expect, it } from 'vitest';
import { CAMPAIGNS, type Campaign } from '../config/ads';
import { adsAllowed, adsFor, campaignProblems, campaignUrl, isRunning, matches, pickCampaigns, pinSponsored } from '../src/lib/ads';
import type { ListingItem } from '../src/lib/catalog';
import type { Product } from '../src/lib/products';

const c = (o: Partial<Campaign> = {}): Campaign => ({
  id: 'leto', advertiser: 'X', slot: 'in-grid', image: '/ads/a.webp', alt: 'A', url: 'https://x.sk/?a=1', from: '2027-01-10', to: '2027-01-20', ...o,
});

describe('reklama', () => {
  it('beží od prvého do posledného dňa vrátane, podľa slovenského času', () => {
    expect(isRunning(c(), new Date('2027-01-09T22:59:00Z'))).toBe(false);
    expect(isRunning(c(), new Date('2027-01-09T23:01:00Z'))).toBe(true);
    expect(isRunning(c(), new Date('2027-01-20T22:59:00Z'))).toBe(true);
    expect(isRunning(c(), new Date('2027-01-20T23:01:00Z'))).toBe(false);
  });

  it('cielenie: bez cieľa všade, inak stačí jedna zhoda', () => {
    expect(matches(undefined, {})).toBe(true);
    expect(matches({ tabs: ['kava'], brands: ['delonghi'] }, { tab: 'kavovary', brand: 'delonghi' })).toBe(true);
    expect(matches({ tabs: ['kava'] }, {})).toBe(false);
  });

  it('vyberie len kampane danej pozície', () => {
    const now = new Date('2027-01-15T12:00:00Z');
    expect(pickCampaigns([c(), c({ id: 'b', slot: 'footer' })], 'footer', {}, now).map((x) => x.id)).toEqual(['b']);
  });

  it('adresa zachová pôvodné parametre a pridá UTM', () => {
    expect(campaignUrl(c())).toBe('https://x.sk/?a=1&utm_source=kavovaryvakcii&utm_medium=banner&utm_campaign=leto');
  });

  it('chyby v zápise kampane', () => {
    expect(campaignProblems(c())).toEqual([]);
    expect(campaignProblems(c({ slot: 'footer', url: 'http://x.sk', from: '2027-02-01', targets: { subs: ['nic'] } }))).toHaveLength(4);
  });

  it('kampane v config/ads.ts sú zapísané správne a vypnutá reklama nič nevráti', () => {
    expect(CAMPAIGNS.flatMap(campaignProblems)).toEqual([]);
    expect(adsFor('footer', {})).toEqual([]);
  });

  it('bez provízií sa reklama neukáže, ani keď je zapnutá', () => {
    expect(adsAllowed(true, 'off')).toBe(false);
    expect(adsAllowed(true, 'on')).toBe(true);
    expect(adsAllowed(false, 'on')).toBe(false);
  });

  it('sponzorovaný variant posunie na začiatok kartu celej skupiny', () => {
    const p = (id: string, groupId?: string) => ({ id, groupId, shop: 'S', brandKey: 'b' }) as Product;
    const items = [p('1'), p('2', 'g')].map((product) => ({ product, moreVariants: 0, shopCount: 1 }) as ListingItem);
    const s = { id: 's', advertiser: 'X', products: ['3'], from: '2027-01-01', to: '2027-01-31' };
    const out = pinSponsored(items, [s], [...items.map((i) => i.product), p('3', 'g')], new Date('2027-01-15'));
    expect(out.map((i) => [i.product.id, i.sponsored])).toEqual([['2', true], ['1', false]]);
  });
});
