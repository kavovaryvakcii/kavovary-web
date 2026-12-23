// Údaje prevádzkovateľa: kontrola úplnosti pred ostrým nasadením. Hodnoty: config/site.ts.
import { OPERATOR } from '../../config/site';
import { isUat } from './env';

export type Operator = typeof OPERATOR;

const REQUIRED: Record<Exclude<keyof Operator, 'vatId'>, string> = {
  name: 'meno alebo obchodné meno',
  address: 'sídlo alebo miesto podnikania',
  ico: 'IČO',
  register: 'register a číslo zápisu',
  phone: 'telefónne číslo',
  supervisor: 'orgán dozoru s adresou',
};

/** IČO: 8 číslic, posledná je kontrolná (váhy 8 až 2, modulo 11). */
export function validIco(ico: string): boolean {
  const d = ico.replace(/\s/g, '');
  if (!/^\d{8}$/.test(d)) return false;
  const sum = [...d.slice(0, 7)].reduce((s, c, i) => s + Number(c) * (8 - i), 0);
  return (11 - (sum % 11)) % 10 === Number(d[7]);
}

export function operatorProblems(op: Operator): string[] {
  const out = (Object.keys(REQUIRED) as (keyof typeof REQUIRED)[]).filter((k) => !op[k].trim()).map((k) => `chýba ${REQUIRED[k]}`);
  if (op.ico.trim() && !validIco(op.ico)) out.push('IČO nie je platné');
  return out;
}

/** Hodnota na zobrazenie; prázdna = označený zástupný text. */
export function operatorField(key: keyof typeof REQUIRED): { text: string; missing: boolean } {
  const v = OPERATOR[key].trim();
  return v ? { text: v, missing: false } : { text: `[doplniť: ${REQUIRED[key]}]`, missing: true };
}

/** Produkcia sa bez úplných údajov nezostaví. ALLOW_PLACEHOLDER_OPERATOR=1 je len na lokálnu kontrolu SEO. */
export function assertOperator(): void {
  const problems = operatorProblems(OPERATOR);
  if (isUat || !problems.length || process.env.ALLOW_PLACEHOLDER_OPERATOR === '1') return;
  throw new Error(`Údaje prevádzkovateľa v config/site.ts (OPERATOR) nie sú úplné: ${problems.join(', ')}.`);
}
