import { describe, expect, it } from 'vitest';
import { absoluteUrl, listingDescription, listingIndexable, listingTitle, seoTitle, truncate, TITLE_MAX } from '../src/lib/seo';

describe('seo', () => {
  it('titulok s príponou, najviac 60 znakov', () => {
    expect(listingTitle('Pákové kávovary', [{ discount: 45 }, { discount: 10 }])).toBe('Pákové kávovary v akcii – zľavy až 45 % | kavovaryvakcii.sk');
    const long = listingTitle('Napeňovače a kanvičky na mlieko', [{ discount: 33 }]);
    expect(long).toBe('Napeňovače a kanvičky na mlieko v akcii | kavovaryvakcii.sk');
    expect(long.length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it('dlhý názov produktu sa skráti po slovách', () => {
    const t = seoTitle(['Klarstein Gusto Classico, pákový kávovar, 1350 W, 20 barov, 1,5 l, nerezová oceľ – 115,90 €']);
    expect(t.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(t.endsWith('… | kavovaryvakcii.sk')).toBe(true);
    expect(truncate('a b c', 10)).toBe('a b c');
  });

  it('popis výpisu má počet a najvyššiu zľavu, najviac 160 znakov', () => {
    const d = listingDescription('Káva', [{ discount: 41 }, { discount: 5 }]);
    expect(d).toContain('2 akciové ponuky');
    expect(d).toContain('zľavy až 41 %');
    expect(d.length).toBeLessThanOrEqual(160);
    expect(listingDescription('X', [{ discount: 0 }])).toContain('1 akciová ponuka');
  });

  it('výpis sa indexuje od 3 produktov', () => {
    expect(listingIndexable(2)).toBe(false);
    expect(listingIndexable(3)).toBe(true);
  });

  it('canonical vždy na ostrú doménu bez parametrov', () => {
    expect(absoluteUrl('/kava/?znacka=tchibo#x')).toBe('https://kavovaryvakcii.sk/kava/');
    expect(absoluteUrl('/')).toBe('https://kavovaryvakcii.sk/');
  });
});
