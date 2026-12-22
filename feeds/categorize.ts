// Zaradenie produktu do taxonómie: výnimka (podľa ID alebo názvu) → pravidlo obchodu
// (najdlhší prefix cesty z feedu) → prípadne Google kategória. Zo slov v názve sa nič nehádá.
import { CATEGORY_MAP, GOOGLE_MAP, type CategoryRule } from '../config/category-map.ts';
import { OVERRIDES, type Override } from '../config/overrides.ts';
import { getSub, type Tab } from '../config/taxonomy.ts';

export function normPath(p: string | null | undefined): string {
  return (p ?? '').trim().replace(/\s*[>|]\s*/g, ' > ').replace(/\s+/g, ' ').toLowerCase();
}

/** Najdlhšie zhodujúce sa pravidlo; vráti kľúč podkategórie alebo null. */
export function matchRules(rules: CategoryRule[], path: string): string | null {
  const c = normPath(path);
  let best: { len: number; sub: string } | null = null;
  for (const [pref, sub] of rules) {
    let len: number;
    if (pref === '*') {
      len = 0;
    } else {
      const p = normPath(pref);
      if (!(c === p || c.startsWith(p + ' > '))) continue;
      len = p.length;
    }
    if (best === null || len > best.len) best = { len, sub };
  }
  return best ? best.sub : null;
}

export function findOverride(
  shop: string,
  itemId: string,
  name: string,
  overrides: Override[] = OVERRIDES,
): { index: number; sub: string | null } | null {
  for (let i = 0; i < overrides.length; i++) {
    const o = overrides[i];
    if (o.shop !== '*' && o.shop !== shop) continue;
    const hit =
      (o.id !== undefined && itemId !== '' && o.id === itemId) ||
      (o.name !== undefined && o.name === name) ||
      (o.namePrefix !== undefined && name.startsWith(o.namePrefix));
    if (hit) return { index: i, sub: o.sub };
  }
  return null;
}

export interface CategorizeInput {
  shop: string;
  path: string;
  name: string;
  itemId?: string;
  googleCategory?: string;
  googleFallback?: boolean;
}

export interface Placement {
  tab: Tab;
  sub: string;
  via: 'override' | 'shop' | 'google';
}

/** Zaradenie produktu, alebo null = nezobrazí sa. usedOverride dostane index uplatnenej výnimky. */
export function categorize(input: CategorizeInput, usedOverride?: (index: number) => void): Placement | null {
  const o = findOverride(input.shop, input.itemId ?? '', input.name);
  let sub: string | null;
  let via: Placement['via'];
  if (o) {
    usedOverride?.(o.index);
    sub = o.sub;
    via = 'override';
  } else {
    sub = matchRules(CATEGORY_MAP[input.shop] ?? [], input.path);
    via = 'shop';
    if (!sub && input.googleFallback && input.googleCategory) {
      sub = matchRules(GOOGLE_MAP, input.googleCategory);
      via = 'google';
    }
  }
  if (!sub) return null;
  const node = getSub(sub);
  if (!node) throw new Error(`Neznáma podkategória "${sub}" (${input.shop}: ${input.path || input.name})`);
  return { tab: node.tab, sub: node.key, via };
}
