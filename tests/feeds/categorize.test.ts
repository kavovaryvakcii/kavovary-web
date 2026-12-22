import { describe, expect, it } from 'vitest';
import { categorize, findOverride, matchRules, normPath } from '../../feeds/categorize.ts';

const c = (shop: string, path: string, name = 'X', extra = {}) => categorize({ shop, path, name, ...extra });

describe('categorize', () => {
  it('normPath zjednotí oddeľovače > a |', () => {
    expect(normPath(' Káva|Zrnková  >  Arabica ')).toBe('káva > zrnková > arabica');
  });
  it('najdlhšie pravidlo vyhrá', () => {
    expect(c('Tchibo.sk', 'Roasted Coffee > Espresso')).toMatchObject({ tab: 'kava', sub: 'zrnkova-a-mleta' });
    expect(c('Tchibo.sk', 'Roasted Coffee > Coffee Capsules > Cafissimo Capsules')).toMatchObject({ tab: 'kava', sub: 'kapsuly' });
    expect(c('Coffeein.sk', 'Kávovary > Hario > V60')).toMatchObject({ tab: 'prislusenstvo', sub: 'baristicke-pomocky' });
    expect(c('Coffeein.sk', 'Kávovary > Moka')).toMatchObject({ tab: 'rucna', sub: 'rucna-ostatne' });
  });
  it('prefix musí sedieť po celých úrovniach', () => {
    expect(c('Coffeein.sk', 'Kávovary extra')).toBeNull();
    expect(matchRules([['A > B', 'x']], 'A > BC')).toBeNull();
  });
  it('"*" zaradí všetko z obchodu', () => {
    expect(c('MilenialCafe.sk', '', 'Čokoľvek')).toMatchObject({ tab: 'kava', sub: 'zrnkova-a-mleta' });
    expect(c('MilenialCafe.sk', 'Degustačná sada')).toMatchObject({ sub: 'degustacne-sady' });
  });
  it('všeobecná kategória kávovarov → Ostatné kávovary, nič sa nehádá z názvu', () => {
    expect(
      c('4Home.sk', 'Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Kávovary', 'Automatický kávovar Philips'),
    ).toMatchObject({ tab: 'kavovary', sub: 'ine' });
  });
  it('výnimky podľa ID aj podľa začiatku názvu', () => {
    expect(c('Coffeein.sk', 'Baristické pomôcky', 'Kniha o káve')).toBeNull();
    expect(c('Coffeein.sk', '', 'Hocijaký názov', { itemId: '835' })).toMatchObject({ sub: 'zrnkova-a-mleta', via: 'override' });
    expect(c('Tchibo.sk', 'Roasted Coffee', 'X', { itemId: '835' })).toMatchObject({ sub: 'zrnkova-a-mleta', via: 'shop' });
    expect(findOverride('Coffeein.sk', '', 'Iný')).toBeNull();
  });
  it('uplatnená výnimka sa nahlási', () => {
    const used: number[] = [];
    c('Coffeein.sk', '', 'X', { itemId: '809' });
    categorize({ shop: 'Coffeein.sk', path: '', name: 'X', itemId: '809' }, (i) => used.push(i));
    expect(used).toHaveLength(1);
  });
  it('Google kategória len pri zapnutom googleFallback', () => {
    const g = { googleCategory: '736' };
    expect(c('Novy.sk', 'Spotrebiče', 'X', g)).toBeNull();
    expect(c('Novy.sk', 'Spotrebiče', 'X', { ...g, googleFallback: true })).toMatchObject({ tab: 'kavovary', sub: 'ine', via: 'google' });
    expect(
      c('Novy.sk', '', 'X', { googleCategory: 'Food, Beverages & Tobacco > Beverages > Coffee', googleFallback: true }),
    ).toMatchObject({ sub: 'zrnkova-a-mleta' });
  });
  it('nezmapovaná kategória sa nezobrazí', () => {
    expect(c('Klarstein.sk', 'Audio > HiFi')).toBeNull();
    expect(c('Neznámy.sk', 'Káva')).toBeNull();
  });
});
