import { describe, expect, it } from 'vitest';
import { operatorProblems, validIco } from '../src/lib/operator';

const full = { name: 'A', address: 'B', ico: '36064220', register: 'C', phone: '+421', supervisor: 'SOI', vatId: '' };

describe('prevádzkovateľ', () => {
  it('IČO s kontrolnou číslicou', () => {
    expect(validIco('36 064 220')).toBe(true);
    expect(validIco('36064221')).toBe(false);
    expect(validIco('123')).toBe(false);
  });
  it('úplné údaje sú bez chýb, IČ DPH je nepovinné', () => {
    expect(operatorProblems(full)).toEqual([]);
  });
  it('chýbajúce a neplatné údaje', () => {
    expect(operatorProblems({ ...full, phone: ' ', ico: '1' })).toEqual(['chýba telefónne číslo', 'IČO nie je platné']);
  });
});
