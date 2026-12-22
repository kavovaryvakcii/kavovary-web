// Port norm_path, najdi_mapovanie, najdi_prepis a zaradit z generate.py.
// Rozdiel: typ kávovaru sa nehádá zo slov v názve (typ_kavovaru_z_nazvu je zrušená);
// pravidlo bez typu alebo s "auto" dá typ "ine" (Ostatné kávovary).
import { MAPA, PREPISY, type Rule, type Tab, type Override } from './mapping.ts';

export function normPath(p: string | null | undefined): string {
  return (p ?? '').trim().replace(/\s*[>|]\s*/g, ' > ').toLowerCase();
}

/** Najdlhšie zhodujúce sa pravidlo pre obchod a cestu kategórie, alebo null. */
export function findMapping(
  shop: string,
  path: string,
  mapa: Record<string, Rule[]> = MAPA,
): { tab: Tab; subtype: string | null } | null {
  const c = normPath(path);
  let best: { len: number; tab: Tab; subtype: string | null } | null = null;
  for (const [pref, tab, subtype] of mapa[shop] ?? []) {
    let len: number;
    if (pref === '*') {
      len = 0;
    } else {
      const p = normPath(pref);
      if (!(c === p || c.startsWith(p + ' > '))) continue;
      len = p.length;
    }
    if (best === null || len > best.len) best = { len, tab, subtype };
  }
  return best ? { tab: best.tab, subtype: best.subtype } : null;
}

export function findOverride(
  shop: string,
  name: string,
  prepisy: Override[] = PREPISY,
): { found: boolean; tab: Tab | null; subtype: string | null } {
  for (const [s, mode, text, tab, subtype] of prepisy) {
    if (s !== '*' && s !== shop) continue;
    if ((mode === 'presne' && name === text) || (mode === 'zaciatok' && name.startsWith(text))) {
      return { found: true, tab, subtype };
    }
  }
  return { found: false, tab: null, subtype: null };
}

/** Záložka a podtyp produktu, alebo null, ak sa produkt nemá zobraziť. */
export function categorize(shop: string, path: string, name: string): { tab: Tab; subtype: string } | null {
  const o = findOverride(shop, name);
  const mapping = o.found ? (o.tab ? { tab: o.tab, subtype: o.subtype } : null) : findMapping(shop, path);
  if (!mapping || !mapping.tab) return null;
  if (mapping.tab === 'kavovary') {
    const subtype = mapping.subtype && mapping.subtype !== 'auto' ? mapping.subtype : 'ine';
    return { tab: 'kavovary', subtype };
  }
  return { tab: mapping.tab, subtype: mapping.tab };
}
