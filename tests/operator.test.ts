import { describe, expect, it } from 'vitest';
import { operatorField, operatorProblems, type Operator, validIco } from '../src/lib/operator';

const full: Operator = { type: 'podnikatel', name: 'A', address: 'B', ico: '36064220', register: 'C', phone: '+421', supervisor: 'SOI', vatId: '' };

describe('prevádzkovateľ', () => {
  it('IČO s kontrolnou číslicou', () => {
    expect(validIco('36 064 220')).toBe(true);
    expect(validIco('36064221')).toBe(false);
    expect(validIco('123')).toBe(false);
  });
  it('úplné údaje sú bez chýb, IČ DPH je nepovinné', () => {
    expect(operatorProblems(full)).toEqual([]);
  });
  it('osoba potrebuje len meno; IČO a register sa pri nej neukážu', () => {
    const person: Operator = { type: 'osoba', name: 'A', address: '', ico: '', register: '', phone: '', supervisor: '', vatId: '' };
    expect(operatorProblems(person, 'off')).toEqual([]);
    expect(operatorProblems({ ...person, name: '' }, 'off')).toEqual(['chýba meno a priezvisko']);
    expect(operatorProblems(person, 'on')).toHaveLength(1);
    expect(operatorField('address', person)).toBeNull();
    expect(operatorField('ico', { ...person, ico: '36064220' })).toBeNull();
    expect(operatorField('name', { ...person, name: '' })?.missing).toBe(true);
    expect(operatorField('ico', { ...full, ico: '' })?.missing).toBe(true);
  });
  it('chýbajúce a neplatné údaje', () => {
    expect(operatorProblems({ ...full, phone: ' ', ico: '1' })).toEqual(['chýba telefónne číslo', 'IČO nie je platné']);
  });
});
