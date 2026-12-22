import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseStats } from '../feeds/stats';
import { makeAffLink } from '../feeds/normalize';
import { activityOf, plural } from '../src/lib/stats';

// Logic.gs je obyčajný JavaScript pre Google Apps Script – načíta sa rovnako, ako ho spustí Google.
const logic = (() => {
  const module = { exports: {} as { clickRow: Function; countById: Function } };
  new Function('module', readFileSync(new URL('../tools/apps-script/Logic.gs', import.meta.url), 'utf-8'))(module);
  return module.exports;
})();

const now = new Date('2026-12-22T12:00:00Z');
const id = 'abcdef012345';

describe('Apps Script: prechod', () => {
  it('platný prechod → riadok hárka', () => {
    const row = logic.clickRow({ type: 'click', id, shop: 'Tchibo.sk', name: 'Káva\nX', price: 12.5, discount: 30.4, page: '/kava/' }, now);
    expect(row).toEqual([now, id, 'Tchibo.sk', 'Káva X', 12.5, 30, '/kava/']);
  });
  it('neplatné ID alebo typ → nič', () => {
    expect(logic.clickRow({ type: 'click', id: 'xyz' }, now)).toBeNull();
    expect(logic.clickRow({ type: 'rating', id }, now)).toBeNull();
    expect(logic.clickRow(null, now)).toBeNull();
  });
  it('dlhé texty sa skrátia, nezmyselná cena a zľava sa vynechajú', () => {
    const row = logic.clickRow({ type: 'click', id, name: 'x'.repeat(500), price: 'abc', discount: 150 }, now);
    expect(row[3]).toHaveLength(200);
    expect(row[4]).toBe('');
    expect(row[5]).toBe('');
  });
});

describe('Apps Script: súhrn za 30 dní', () => {
  it('počíta podľa ID len posledných 30 dní', () => {
    const d = (days: number) => new Date(now.getTime() - days * 86_400_000);
    const rows = [[d(1), id], [d(29), id], [d(31), id], [d(2), 'ffffff000000'], ['', ''], [d(1), ' ABCDEF012345 ']];
    expect(logic.countById(rows, 0, 1, now, 30)).toEqual({ [id]: 3, ffffff000000: 1 });
  });
});

describe('štatistika na webe', () => {
  it('parseStats vynechá neplatné záznamy, odmietne nezmysel', () => {
    expect(parseStats({ generatedAt: 'x', days: 30, clicks: { [id]: 4, bad: 3, ffffff000000: -1 }, sales: null })).toEqual({
      generatedAt: 'x', days: 30, clicks: { [id]: 4 }, sales: {},
    });
    expect(parseStats('<html>')).toBeNull();
    expect(parseStats({})).toBeNull();
  });
  it('číslo sa ukáže od 3, predaje majú prednosť pred prechodmi', () => {
    const s = { generatedAt: '', days: 30, clicks: { [id]: 2, ffffff000000: 5 }, sales: { ffffff000000: 3 } };
    expect(activityOf({ id }, s)).toBeNull();
    expect(activityOf({ id: 'ffffff000000' }, s)?.long).toBe('Cez nás kúpili 3 ľudia za posledných 30 dní');
    expect(activityOf({ id: 'ffffff000000' }, { ...s, sales: {} })?.long).toBe('5 prechodov do obchodu za posledných 30 dní');
    expect(activityOf({ id }, undefined)).toBeNull();
  });
  it('slovenské tvary', () => {
    expect([1, 2, 4, 5, 21].map((n) => plural(n, 'a', 'b', 'c'))).toEqual(['a', 'b', 'b', 'c', 'c']);
  });
});

describe('sub-ID v odkaze Dognet', () => {
  it('bez nastavenia sa odkaz nemení, s nastavením pribudne parameter', () => {
    const url = 'https://www.tchibo.sk/kava-p1.html';
    expect(makeAffLink(url)).toBe(makeAffLink(url, undefined, { param: null, value: id }));
    expect(makeAffLink(url, undefined, { param: 'data1', value: id })).toMatch(/^https:\/\/go\.dognet\.com\/\?chid=pHNF5Pnw&data1=abcdef012345&url=/);
  });
});
