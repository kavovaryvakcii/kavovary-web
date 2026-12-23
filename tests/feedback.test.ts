import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const read = (f: string) => readFileSync(new URL(`../tools/apps-script/${f}`, import.meta.url), 'utf-8');
const logic = (() => {
  const module = { exports: {} as Record<string, Function> };
  new Function('module', read('Logic.gs'))(module);
  return module.exports;
})();

const now = new Date('2027-01-10T12:00:00Z');
const msg = { type: 'feedback', stars: 4, text: 'Dobré', email: 'a@b.sk', website: '', page: 'kavovaryvakcii.sk/kava/', width: 390, ms: 5000 };

describe('Apps Script: spätná väzba', () => {
  it('platná správa → riadok', () => {
    expect(logic.feedbackRow(msg, now)).toEqual([now, 'Produkcia', 4, 'Dobré', 'a@b.sk', 'kavovaryvakcii.sk/kava/', 'mobil (390 px)']);
    expect(logic.feedbackRow({ ...msg, page: 'uat.kavovaryvakcii.sk/', width: 1366 }, now).slice(1, 2)).toEqual(['UAT']);
  });
  it('robot, 501 znakov a zlé hviezdičky sa odmietnu', () => {
    for (const bad of [{ website: 'x' }, { ms: 2000 }, { ms: undefined }, { text: 'x'.repeat(501) }, { stars: 6 }, { stars: 2.5 }, { type: 'rating' }]) {
      expect(logic.feedbackRow({ ...msg, ...bad }, now)).toBeNull();
    }
  });
  it('neplatný e-mail sa vynechá, správa ostane', () => {
    expect(logic.feedbackRow({ ...msg, email: 'a@b.sk, c@d.sk' }, now)[4]).toBe('');
  });
  it('text sa nespustí ako vzorec', () => {
    expect(logic.safeRow([now, 5, '=IMPORTXML("x")', '+1', 'ok'])).toEqual([now, 5, '\'=IMPORTXML("x")', "'+1", 'ok']);
  });
  it('e-mail a týždenný súhrn', () => {
    const uat = logic.feedbackRow({ ...msg, page: 'uat.kavovaryvakcii.sk/' }, now);
    expect(logic.feedbackMail(uat)).toMatchObject({ subject: '[UAT] ★★★★☆ – nová spätná väzba', replyTo: 'a@b.sk' });
    const old = [new Date('2027-01-01'), 'Produkcia', 1, 'staré', '', '', ''];
    const sum = logic.weeklyFeedback([old, uat, [now, 'Produkcia', 5, '', '', '', '']], now);
    expect(sum.subject).toBe('Spätná väzba za týždeň: 2×, priemer 4,5');
    expect(sum.body).not.toContain('staré');
    expect(logic.weeklyFeedback([old], now)).toBeNull();
  });
  it('na zmazanie sú len riadky staršie ako 24 mesiacov, odzadu', () => {
    const r = (d: string) => [new Date(d)];
    expect(logic.expiredRows([r('2024-01-01'), r('2025-01-09'), r('2025-01-11'), r('2027-01-01')], now, 24)).toEqual([3, 2]);
  });
});

/** Code.gs s náhradou Google služieb. */
function script(mailFails = false) {
  const sheets: Record<string, unknown[][]> = {};
  const mails: unknown[][] = [];
  const cache = new Map<string, string>();
  const range = { insertCheckboxes() {} };
  const g = {
    SpreadsheetApp: {
      getActive: () => ({
        getOwner: () => ({ getEmail: () => 'majitel@example.com' }),
        getSheetByName: (n: string) => ({
          appendRow: (row: unknown[]) => (sheets[n] ??= []).push(row),
          getLastRow: () => (sheets[n]?.length ?? 0) + 1,
          getRange: () => range,
        }),
      }),
    },
    MailApp: { sendEmail: (...a: unknown[]) => { if (mailFails) throw new Error('limit'); mails.push(a); } },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    Utilities: { formatDate: (d: Date) => d.toISOString().slice(0, 13) },
    console: { error() {} },
    ContentService: { createTextOutput: (t: string) => t },
  };
  const doPost = new Function(...Object.keys(g), `${read('Logic.gs').replace(/if \(typeof module[^\n]*/, '')}\n${read('Code.gs')}\nreturn doPost;`)(...Object.values(g));
  return { sheets, mails, post: (o: object) => doPost({ postData: { contents: JSON.stringify(o) } }) };
}

describe('Apps Script: doPost', () => {
  it('uloží riadok a pošle e-mail', () => {
    const s = script();
    s.post({ ...msg, text: '=1+1' });
    expect(s.sheets['Spätná väzba']).toHaveLength(1);
    expect(s.sheets['Spätná väzba'][0][3]).toBe("'=1+1");
    expect(s.mails[0][0]).toBe('majitel@example.com');
    expect(s.sheets['Hodnotenia']).toBeUndefined();
  });
  it('správa sa uloží, aj keď e-mail zlyhá', () => {
    const s = script(true);
    s.post(msg);
    expect(s.sheets['Spätná väzba']).toHaveLength(1);
  });
  it('najviac 30 správ za hodinu', () => {
    vi.useFakeTimers({ now });
    const s = script();
    for (let i = 0; i < 40; i++) s.post(msg);
    expect([s.sheets['Spätná väzba'].length, s.mails.length]).toEqual([30, 30]);
    vi.setSystemTime(new Date('2027-01-10T13:00:00Z'));
    s.post(msg);
    vi.useRealTimers();
    expect(s.mails).toHaveLength(31);
  });
  it('prechod aj hodnotenie fungujú ako doteraz', () => {
    const s = script();
    s.post({ type: 'click', id: 'abcdef012345', shop: 'X', name: 'Y', price: 1, discount: 2, page: '/' });
    s.post({ type: 'rating', id: 'abcdef012345', key: 'abcdef012345', stars: 5, text: 'ok' });
    expect([s.sheets['Prechody'].length, s.sheets['Hodnotenia'].length, s.mails.length]).toEqual([1, 1, 0]);
  });
});
