// Údaje prevádzkovateľa: kontrola úplnosti pred ostrým nasadením. Hodnoty: config/site.ts.
import { MONETIZATION, OPERATOR, type Operator } from '../../config/site';
import { isUat } from './env';

export type { Operator };
type Field = Exclude<keyof Operator, 'type' | 'vatId'>;

const label = (k: Field, type: Operator['type']): string => (type === 'osoba' && k === 'name' ? 'meno a priezvisko' : LABELS[k]);
const LABELS: Record<Field, string> = {
  name: 'meno alebo obchodné meno',
  address: 'sídlo alebo miesto podnikania',
  ico: 'IČO',
  register: 'register a číslo zápisu',
  phone: 'telefónne číslo',
  supervisor: 'orgán dozoru s adresou',
};

/** Čo musí byť vyplnené. E-mail (CONTACT_EMAIL) je na stránke vždy. */
const REQUIRED: Record<Operator['type'], Field[]> = {
  osoba: ['name'],
  podnikatel: ['name', 'address', 'ico', 'register', 'phone', 'supervisor'],
};
/** Čo sa pri type vôbec môže ukázať (osoba nemá IČO ani register). */
const SHOWN: Record<Operator['type'], Field[]> = {
  osoba: ['name', 'address', 'phone', 'supervisor'],
  podnikatel: REQUIRED.podnikatel,
};

/** IČO: 8 číslic, posledná je kontrolná (váhy 8 až 2, modulo 11). */
export function validIco(ico: string): boolean {
  const d = ico.replace(/\s/g, '');
  if (!/^\d{8}$/.test(d)) return false;
  const sum = [...d.slice(0, 7)].reduce((s, c, i) => s + Number(c) * (8 - i), 0);
  return (11 - (sum % 11)) % 10 === Number(d[7]);
}

export function operatorProblems(op: Operator, monetization: 'off' | 'on' = MONETIZATION): string[] {
  const out = REQUIRED[op.type].filter((k) => !op[k].trim()).map((k) => `chýba ${label(k, op.type)}`);
  if (op.type === 'podnikatel' && op.ico.trim() && !validIco(op.ico)) out.push('IČO nie je platné');
  if (op.type === 'osoba' && monetization === 'on') out.push("so zapnutými províziami musí byť type 'podnikatel'");
  return out;
}

/** Hodnota na zobrazenie; prázdna povinná = označený zástupný text, prázdna nepovinná = null (nezobrazí sa). */
export function operatorField(key: Field, op: Operator = OPERATOR): { text: string; missing: boolean } | null {
  if (!SHOWN[op.type].includes(key)) return null;
  const v = op[key].trim();
  if (v) return { text: v, missing: false };
  return REQUIRED[op.type].includes(key) ? { text: `[doplniť: ${label(key, op.type)}]`, missing: true } : null;
}

/** Produkcia sa bez úplných údajov nezostaví. ALLOW_PLACEHOLDER_OPERATOR=1 je len na lokálnu kontrolu SEO. */
export function assertOperator(): void {
  const problems = operatorProblems(OPERATOR);
  if (isUat || !problems.length || process.env.ALLOW_PLACEHOLDER_OPERATOR === '1') return;
  throw new Error(`Údaje prevádzkovateľa v config/site.ts (OPERATOR) nie sú v poriadku: ${problems.join(', ')}.`);
}
