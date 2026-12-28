// Code.gs nad tabuľkou v pamäti: založenie hárkov a hárok „Prehľad“ s mesačným súhrnom.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (f: string) => readFileSync(new URL(`../tools/apps-script/${f}`, import.meta.url), 'utf-8');

class Sheet {
  cells: unknown[][] = [];
  getLastRow = () => this.cells.length;
  clear = () => void (this.cells = []);
  setFrozenRows() {}
  setColumnWidth() {}
  autoResizeColumns() {}
  getRange(row: number | string, col = 1, rows = 1, cols = 1) {
    const range = {
      setNumberFormat: () => range, setFontWeight: () => range, setWrap: () => range, insertCheckboxes: () => range,
      setValue: (v: unknown) => range.setValues([[v]]),
      setValues: (vals: unknown[][]) => {
        if (vals.some((r) => r.length !== vals[0].length) || (rows > 1 && (vals.length !== rows || vals[0].length !== cols))) throw new Error('rozmer oblasti nesedí');
        vals.forEach((r, i) => r.forEach((v, j) => ((this.cells[Number(row) - 1 + i] ??= [])[col - 1 + j] = v)));
        return range;
      },
      getValues: () => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => this.cells[Number(row) - 1 + i]?.[col - 1 + j] ?? '')),
    };
    return range;
  }
}

it('setup založí Sadzby len raz, prehľad ukáže mesačný odhad', () => {
  const sheets: Record<string, Sheet> = {};
  const ss = { getSheetByName: (n: string) => sheets[n] ?? null, insertSheet: (n: string) => (sheets[n] = new Sheet()) };
  const trigger = { timeBased: () => trigger, everyHours: () => trigger, onWeekDay: () => trigger, atHour: () => trigger, create() {} };
  const g = {
    SpreadsheetApp: { getActive: () => ss },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => trigger, WeekDay: { MONDAY: 1 } },
    Session: { getScriptTimeZone: () => 'Europe/Bratislava' },
    Utilities: { formatDate: (d: Date, _tz: string, f: string) => d.toISOString().slice(0, f === 'yyyy-MM' ? 7 : 10) },
  };
  const { setup, updateOverview } = new Function(...Object.keys(g), `${read('Logic.gs').replace(/if \(typeof module[^\n]*/, '')}\n${read('Code.gs')}\nreturn { setup, updateOverview };`)(...Object.values(g));
  setup();
  expect(sheets.Prechody.cells[0].at(-1)).toBe('Kategória');
  expect(sheets.Sadzby.cells.map((r) => r[0])).toEqual(['Obchod', 'Coffeein.sk', 'MilenialCafe.sk', 'Klarstein.sk', '4Home.sk', 'Tchibo.sk']);

  sheets.Sadzby.cells[5] = ['Tchibo.sk', '', 0.1, 0.05, 'moja poznámka'];
  const now = new Date();
  sheets.Prechody.cells.push([now, 'abcdef012345', 'Tchibo.sk', 'X', 100, 20, 'kavovaryvakcii.sk/', 'Káva']);
  sheets.Prechody.cells.push([now, 'abcdef012345', 'Tchibo.sk', 'X', 100, 20, 'uat.kavovaryvakcii.sk/', 'Káva']);
  setup();
  updateOverview();
  expect(sheets.Sadzby.cells[5]).toEqual(['Tchibo.sk', '', 0.1, 0.05, 'moja poznámka']);
  const month = now.toISOString().slice(0, 7);
  expect(sheets['Prehľad'].cells[3].slice(18)).toEqual(['Mesiac', 'Obchod', 'Kategória', 'Prechody', 'Priemerná cena €', 'Odhad provízie €']);
  expect(sheets['Prehľad'].cells.slice(4).map((r) => r.slice(18))).toEqual([[month, 'Spolu', '', 1, 100, 0.5], [month, 'Tchibo.sk', 'Káva', 1, 100, 0.5]]);
});
