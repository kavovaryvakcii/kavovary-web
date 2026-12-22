import { describe, expect, it } from 'vitest';
import { emptyState, parseFilterState, serializeFilterState } from '../src/lib/filter-state';

describe('filter-state', () => {
  it('prázdna adresa = predvolený stav a späť prázdny reťazec', () => {
    expect(parseFilterState('')).toEqual(emptyState());
    expect(serializeFilterState(emptyState())).toBe('');
  });

  it('číta všetky parametre', () => {
    const s = parseFilterState('?kategoria=kava&typ=kapsuly&znacka=tchibo,bialetti&cena=150&zoradit=cena-vzostupne&q=barista%20crema');
    expect(s).toEqual({ category: 'kava', sub: 'kapsuly', brands: ['tchibo', 'bialetti'], price: 150, sort: 'price-asc', q: 'barista crema' });
  });

  it('zápis a čítanie dajú ten istý stav, čiarky ostanú čitateľné', () => {
    const s = { category: 'kavovary', sub: 'pakove', brands: ['klarstein', 'sencor'], price: 400, sort: 'price-desc' as const, q: 'espresso' };
    const url = serializeFilterState(s);
    expect(url).toBe('?kategoria=kavovary&typ=pakove&znacka=klarstein,sencor&cena=400&zoradit=cena-zostupne&q=espresso');
    expect(parseFilterState(url)).toEqual(s);
  });

  it('neznáme a nebezpečné hodnoty ignoruje', () => {
    const s = parseFilterState('?kategoria=<script>&typ=x&znacka=ok,<b>,ok,&cena=123&zoradit=nahodne&q=' + 'a'.repeat(300));
    expect(s.category).toBe('all');
    expect(s.sub).toBe('all'); // typ bez kategórie nedáva zmysel
    expect(s.brands).toEqual(['ok']);
    expect(s.price).toBeNull();
    expect(s.sort).toBe('discount-desc');
    expect(s.q.length).toBe(100);
  });

  it('predvolené hodnoty sa do adresy nepíšu', () => {
    expect(serializeFilterState({ ...emptyState(), sub: 'pakove', q: '  ' })).toBe('');
  });
});
