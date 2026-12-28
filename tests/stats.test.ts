import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseStats } from '../feeds/stats';
import { makeAffLink } from '../feeds/normalize';
import { activityOf, plural, ratingKey, ratingOf, starsText } from '../src/lib/stats';

// Logic.gs je obyčajný JavaScript pre Google Apps Script – načíta sa rovnako, ako ho spustí Google.
const logic = (() => {
  const module = { exports: {} as Record<string, Function> };
  new Function('module', readFileSync(new URL('../tools/apps-script/Logic.gs', import.meta.url), 'utf-8'))(module);
  return module.exports;
})();

const now = new Date('2026-12-22T12:00:00Z');
const id = 'abcdef012345';

describe('Apps Script: prechod', () => {
  it('platný prechod → riadok hárka', () => {
    const row = logic.clickRow({ type: 'click', id, shop: 'Tchibo.sk', name: 'Káva\nX', price: 12.5, discount: 30.4, page: '/kava/', category: 'Káva' }, now);
    expect(row).toEqual([now, id, 'Tchibo.sk', 'Káva X', 12.5, 30, '/kava/', 'Káva']);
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
      generatedAt: 'x', days: 30, clicks: { [id]: 4 }, sales: {}, ratings: {},
    });
    expect(parseStats('<html>')).toBeNull();
    expect(parseStats({})).toBeNull();
  });
  it('číslo sa ukáže od 3, predaje majú prednosť pred prechodmi', () => {
    const s = { generatedAt: '', days: 30, clicks: { [id]: 2, ffffff000000: 5 }, sales: { ffffff000000: 3 }, ratings: {} };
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

describe('Apps Script: prehľad (bez vzorcov)', () => {
  const ov = (logic as unknown as { overview: Function }).overview;
  const d = (days: number) => new Date(now.getTime() - days * 86_400_000);
  it('súčty a priemery podľa obchodu, dní a produktov za 30 dní', () => {
    const clicks = [
      [d(1), id, 'Tchibo.sk', 'Káva A', 10, 20, '/'],
      [d(1), id, 'Tchibo.sk', 'Káva A', 12, 30, '/'],
      [d(2), 'ffffff000000', 'Coffeein.sk', 'Káva B', '', '', '/'],
      [d(40), id, 'Tchibo.sk', 'Káva A', 99, 99, '/'],
      ['', '', '', '', '', '', ''],
    ];
    const sales = [[d(3), id, 'Tchibo.sk', '25,50', 1.5, ''], [d(4), '', 'Tchibo.sk', 10, 0.5, '']];
    const o = ov(clicks, sales, now, 30);
    expect(o.byShop).toEqual([['Tchibo.sk', 2, 11], ['Coffeein.sk', 1, '']]);
    expect(o.byDay).toEqual([[d(1).toISOString().slice(0, 10), 2], [d(2).toISOString().slice(0, 10), 1]]);
    expect(o.top[0]).toEqual(['Káva A', 'Tchibo.sk', 2, 11, 25]);
    expect(o.sales).toEqual([['Tchibo.sk', 2, 35.5, 2]]);
  });
  it('prázdne hárky', () => {
    expect(ov([], [], now, 30)).toEqual({ byShop: [], byDay: [], top: [], sales: [] });
  });
});

describe('Apps Script: mesačný súhrn', () => {
  const month = (d: Date) => d.toISOString().slice(0, 7);
  const live = 'kavovaryvakcii.sk/kava/';
  const click = (day: string, shop: string, price: number | '', page: string, cat?: string) => [new Date(day), id, shop, 'X', price, 10, page, cat];
  const clicks = [
    click('2027-02-03', 'Tchibo.sk', 100, live, 'Káva'),
    click('2027-02-04', 'Tchibo.sk', 200, 'www.' + live, 'Káva'),
    click('2027-02-05', 'Tchibo.sk', 50, live, 'Kávovary'),
    click('2027-02-05', 'Coffeein.sk', 10, live, 'Káva'),
    click('2027-02-05', 'Tchibo.sk', 999, 'uat.kavovaryvakcii.sk/', 'Káva'),
    click('2027-02-05', 'Tchibo.sk', 999, 'zlykavovaryvakcii.sk/', 'Káva'),
    click('2027-01-05', 'Tchibo.sk', '', live),
  ];
  it('len ostrý web, sadzba kategórie má prednosť pred sadzbou obchodu', () => {
    // 0.1 = bunka vo formáte percent, 5 = číslo napísané bez neho
    const rates = [['tchibo.sk ', '', 0.1, 5, ''], ['Tchibo.sk', 'Kávovary', 0.02, 0.05, ''], ['Coffeein.sk', '', '', '', '']];
    expect(logic.monthly(clicks, rates, month, 12)).toEqual([
      ['2027-02', 'Spolu', '', 4, 90, 'aspoň 1,55'],
      ['2027-02', 'Tchibo.sk', 'Káva', 2, 150, 1.5],
      ['2027-02', 'Coffeein.sk', 'Káva', 1, 10, 'chýba sadzba'],
      ['2027-02', 'Tchibo.sk', 'Kávovary', 1, 50, 0.05],
      ['2027-01', 'Spolu', '', 1, '', 'chýba sadzba'],
      ['2027-01', 'Tchibo.sk', 'neuvedená', 1, '', 'chýba cena'],
    ]);
  });
  it('úplné sadzby dajú číslo, počet mesiacov je obmedzený, bez dát prázdne', () => {
    expect(logic.monthly(clicks.slice(0, 2), [['Tchibo.sk', '', '10', '5', '']], month, 12)[0][5]).toBe(1.5);
    expect(logic.monthly(clicks, [], month, 1).every((r: string[]) => r[0] === '2027-02')).toBe(true);
    expect(logic.monthly([], [], month, 12)).toEqual([]);
  });
});

describe('diagnostika odpovede Google', () => {
  it('z HTML vyberie názov a začiatok textu', async () => {
    const { describeHtml } = await import('../feeds/stats');
    expect(describeHtml('<!doctype html><html><head><title>Prihlásenie – Účty Google</title><style>x{}</style></head><body><div>Prihláste sa</div></body></html>'))
      .toBe('stránka „Prihlásenie – Účty Google“ – Prihlásenie – Účty Google Prihláste sa');
  });
});

describe('hodnotenia (5D)', () => {
  const L = logic as Record<string, Function>;
  const ok = { type: 'rating', id, key: 'ean:4006067123456', stars: 4, text: '  Výborná\u0007 káva  ', name: 'Káva', page: 'x/' };
  it('platné hodnotenie → riadok, text orezaný, neschválené', () => {
    expect(L.ratingRow(ok, now)).toEqual([now, id, 'ean:4006067123456', 4, 'Výborná  káva', false, 'Káva', 'x/']);
  });
  it('odmietne robota, zlé hviezdičky, zlý kľúč; text najviac 500 znakov', () => {
    expect(L.ratingRow({ ...ok, website: 'http://spam' }, now)).toBeNull();
    for (const stars of [0, 6, 3.5, 'x']) expect(L.ratingRow({ ...ok, stars }, now)).toBeNull();
    expect(L.ratingRow({ ...ok, key: 'ean:12' }, now)).toBeNull();
    expect(L.ratingRow({ ...ok, type: 'click' }, now)).toBeNull();
    expect(L.ratingRow({ ...ok, text: 'x'.repeat(900) }, now)[4]).toHaveLength(500);
    expect(L.ratingRow({ ...ok, text: undefined }, now)[4]).toBe('');
  });
  it('súhrn: hviezdičky hneď, text len schválený, najnovšie hore', () => {
    const k = 'ean:4006067123456';
    const rows = [
      [new Date('2026-12-01'), id, k, 5, 'Super', true],
      [new Date('2026-12-10'), id, k, 3, 'Neschválený', false],
      [new Date('2026-12-15'), id, k, 4, 'Dobré', 'TRUE'],
      [new Date('2026-12-16'), id, id, 2, '', false],
      [new Date('2026-12-16'), id, 'zly', 5, 'x', true],
    ];
    const r = L.ratingsSummary(rows, false);
    expect(r[k]).toEqual({ count: 3, sum: 12, reviews: [{ stars: 4, text: 'Dobré', date: '2026-12-15' }, { stars: 5, text: 'Super', date: '2026-12-01' }] });
    expect(r[id]).toEqual({ count: 1, sum: 2, reviews: [] });
    expect(L.ratingsSummary(rows, true)[k].count).toBe(2);
    expect(L.pendingReviews(rows)).toBe(1);
  });
  it('web: kľúč podľa EAN, priemer, hviezdičky', () => {
    expect(ratingKey({ id, ean: '0 4006067 123456' })).toBe('ean:4006067123456');
    expect(ratingKey({ id, ean: '123' })).toBe(id);
    const s = { generatedAt: '', days: 30, clicks: {}, sales: {}, ratings: { [id]: { count: 3, sum: 13, reviews: [] } } };
    expect(ratingOf({ id }, s)?.avg).toBe(4.3);
    expect(starsText(4.3)).toBe('★★★★☆');
    expect(ratingOf({ id: 'ffffff000000' }, s)).toBeNull();
  });
  it('parseStats: neplatné hodnotenia vynechá', () => {
    const p = parseStats({ clicks: {}, ratings: { [id]: { count: 2, sum: 11, reviews: [] }, 'ean:4006067123456': { count: 1, sum: 5, reviews: [{ stars: 5, text: ' A ', date: '2026-12-01T00' }, { stars: 9, text: 'x' }] } } });
    expect(p?.ratings).toEqual({ 'ean:4006067123456': { count: 1, sum: 5, reviews: [{ stars: 5, text: 'A', date: '2026-12-01' }] } });
  });
});
