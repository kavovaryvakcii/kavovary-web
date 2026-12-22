// Normalizácia značiek: kľúč (port kluc_znacky), aliasy a zobrazovaný názov.
import { BRAND_MERGE, BRAND_NAMES } from '../config/brand-aliases.ts';
import { brandKey } from './normalize.ts';

export const OTHER_BRAND = { key: 'ine', name: 'Iné' };

/** Zjednotí značky naprieč obchodmi. Vstup: surové názvy značiek v poradí produktov. */
export function makeBrandResolver(): (raw: string) => { key: string; name: string } {
  const firstSeen = new Map<string, string>();
  return (raw: string) => {
    const name = raw.trim();
    let k = name ? brandKey(name) : '';
    if (!k) return OTHER_BRAND;
    k = BRAND_MERGE[k] ?? k;
    if (!firstSeen.has(k)) firstSeen.set(k, name);
    return { key: k, name: BRAND_NAMES[k] ?? firstSeen.get(k)! };
  };
}
