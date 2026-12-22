import { describe, expect, it } from 'vitest';
import { makeBrandResolver } from '../../feeds/brands.ts';

describe('značky', () => {
  it('zápisy jednej značky sa zlúčia, názov podľa aliasu', () => {
    const r = makeBrandResolver();
    expect(r('DeLonghi')).toEqual({ key: 'delonghi', name: "De'Longhi" });
    expect(r("De'Longhi")).toEqual({ key: 'delonghi', name: "De'Longhi" });
    expect(r('Coffeein')).toEqual({ key: 'coffeein', name: 'COFFEEIN' });
  });
  it('bez aliasu sa použije prvý zápis', () => {
    const r = makeBrandResolver();
    expect(r('Bialetti')).toEqual({ key: 'bialetti', name: 'Bialetti' });
    expect(r('BIALETTI')).toEqual({ key: 'bialetti', name: 'Bialetti' });
  });
  it('prázdna značka = Iné', () => {
    expect(makeBrandResolver()('  ')).toEqual({ key: 'ine', name: 'Iné' });
  });
});
