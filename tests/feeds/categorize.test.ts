import { describe, expect, it } from 'vitest';
import { categorize, findMapping, normPath } from '../../feeds/categorize.ts';

describe('categorize', () => {
  it('normPath zjednotí oddeľovače > a |', () => {
    expect(normPath(' Káva|Zrnková  >  Arabica ')).toBe('káva > zrnková > arabica');
  });
  it('najdlhšie pravidlo vyhrá', () => {
    expect(findMapping('Coffeein.sk', 'Kávovary > Moka')).toEqual({ tab: 'rucna', subtype: null });
    expect(findMapping('Coffeein.sk', 'Kávovary > Hario > V60')).toEqual({ tab: 'prislusenstvo', subtype: null });
  });
  it('prefix musí sedieť po celých úrovniach', () => {
    expect(findMapping('Coffeein.sk', 'Kávovary extra')).toBeNull();
  });
  it('"*" zaradí všetko z obchodu', () => {
    expect(categorize('MilenialCafe.sk', '', 'Čokoľvek')).toEqual({ tab: 'kava', subtype: 'kava' });
  });
  it('typ kávovaru z pravidla', () => {
    expect(categorize('Tchibo.sk', 'Machines & Brewers > Capsule Machines', 'X')).toEqual({ tab: 'kavovary', subtype: 'kapsulovy' });
  });
  it('"auto" už nehádá zo slov v názve – ide do Ostatné', () => {
    expect(
      categorize('4Home.sk', 'Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Kávovary', 'Automatický kávovar Philips'),
    ).toEqual({ tab: 'kavovary', subtype: 'ine' });
  });
  it('výnimky: skrytie aj preradenie', () => {
    expect(categorize('Coffeein.sk', 'Baristické pomôcky', 'Kniha o káve')).toBeNull();
    expect(categorize('Coffeein.sk', 'Iné', 'Káva 200g Lásky')).toEqual({ tab: 'kava', subtype: 'kava' });
  });
  it('nezmapovaná kategória sa nezobrazí', () => {
    expect(categorize('Klarstein.sk', 'Audio > HiFi', 'Reproduktor')).toBeNull();
    expect(categorize('Neznámy.sk', 'Káva', 'Káva')).toBeNull();
  });
});
