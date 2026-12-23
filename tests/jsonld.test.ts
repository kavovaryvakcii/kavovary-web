import { describe, expect, it } from 'vitest';
import { breadcrumbLd, jsonLdString, productLd, websiteLd } from '../src/lib/jsonld';

const base = { name: 'Kávovar', path: '/produkt/kavovar-x-abc123/', images: ['https://x/1.jpg'], brand: 'Sencor', ean: '8590669284525', description: 'Popis' };

describe('JSON-LD', () => {
  it('jedna ponuka = Offer v EUR, bez hodnotení', () => {
    const ld = productLd({ ...base, offers: [{ shop: '4Home.sk', price: 79.99, url: 'https://kavovaryvakcii.sk/produkt/kavovar-x-abc123/' }] });
    expect(ld['@type']).toBe('Product');
    expect(ld.gtin).toBe('8590669284525');
    expect(ld.offers).toMatchObject({ '@type': 'Offer', price: '79.99', priceCurrency: 'EUR' });
    expect(JSON.stringify(ld)).not.toContain('aggregateRating');
  });

  it('viac obchodov = AggregateOffer s najnižšou a najvyššou cenou', () => {
    const ld = productLd({ ...base, offers: [{ shop: 'A', price: 10, url: 'u' }, { shop: 'B', price: 12.5, url: 'u' }] });
    expect(ld.offers).toMatchObject({ '@type': 'AggregateOffer', lowPrice: '10.00', highPrice: '12.50', offerCount: 2 });
  });

  it('neplatný EAN sa nevloží', () => {
    expect(productLd({ ...base, ean: 'abc', offers: [{ shop: 'A', price: 1, url: 'u' }] }).gtin).toBeUndefined();
  });

  it('texty z feedov nemôžu ukončiť <script>', () => {
    const s = jsonLdString(productLd({ ...base, name: 'Zlý </script><script>alert(1)</script>', offers: [{ shop: 'A', price: 1, url: 'u' }] }));
    expect(s).not.toContain('</');
    expect(JSON.parse(s).name).toBe('Zlý </script><script>alert(1)</script>');
  });

  it('omrvinky a web', () => {
    const b = breadcrumbLd([{ label: 'Káva', href: '/kava/' }, { label: 'Kapsuly' }], '/kava/kapsuly/');
    expect((b.itemListElement as { item: string }[]).map((i) => i.item)).toEqual([
      'https://kavovaryvakcii.sk/', 'https://kavovaryvakcii.sk/kava/', 'https://kavovaryvakcii.sk/kava/kapsuly/',
    ]);
    const skip = breadcrumbLd([{ label: 'Káva', href: '/kava/' }, { label: 'Bez stránky' }, { label: 'Produkt' }], '/produkt/x/');
    expect((skip.itemListElement as { name: string }[]).map((i) => i.name)).toEqual(['Úvod', 'Káva', 'Produkt']);
    expect(websiteLd().map((x) => x['@type'])).toEqual(['WebSite', 'Organization']);
  });
});
