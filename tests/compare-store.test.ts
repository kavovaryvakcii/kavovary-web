import { describe, expect, it } from 'vitest';
import { addItem, parseStored, removeItem, type CompareItem } from '../src/lib/compare-store';

const item = (id: string): CompareItem => ({
  id, name: `Produkt ${id}`, shop: 'Obchod', price: '10.00 €', old: '', badge: '', img: '/a.jpg', href: `/produkt/${id}/`, aff: 'https://go.dognet.com/?chid=1', track: { pid: id },
});

describe('compare-store', () => {
  it('pridá najviac 3 a nepridá duplicitu', () => {
    let list: CompareItem[] = [];
    for (const id of ['a', 'b', 'c']) list = addItem(list, item(id)).list;
    expect(list.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(addItem(list, item('d')).result).toBe('full');
    expect(addItem(list, item('a')).result).toBe('exists');
  });

  it('odoberie podľa ID', () => {
    expect(removeItem([item('a'), item('b')], 'a').map((i) => i.id)).toEqual(['b']);
  });

  it('načíta uložený výber a zahodí poškodené údaje', () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored('nie je json')).toEqual([]);
    expect(parseStored('{"a":1}')).toEqual([]);
    const raw = JSON.stringify([item('a'), { id: 'x' }, item('a'), { ...item('b'), aff: 'javascript:alert(1)', track: { pid: 'b', 'zly kluc': 'x' } }, item('c'), item('d')]);
    const list = parseStored(raw);
    expect(list.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(list[1].aff).toBe('');
    expect(list[1].track).toEqual({ pid: 'b' });
  });
});
