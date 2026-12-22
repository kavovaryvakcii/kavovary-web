// Porovnanie dvoch obchodov s rovnakým sortimentom (Electronic-star.sk × Klarstein.sk).
// Pravidlo majiteľa: Electronic-star ponechať, len ak má iné ceny alebo akcie ako Klarstein.
import { computePrices } from './normalize.ts';
import type { FeedRecord } from './parse.ts';

export interface SisterComparison {
  shop: string;
  other: string;
  total: number; // produkty obchodu (na sklade)
  common: number; // aj v druhom obchode (podľa EAN, inak podľa názvu)
  samePrice: number; // spoločné s rovnakou cenou aj zľavou
  cheaper: number; // spoločné, v obchode lacnejšie
  dearer: number; // spoločné, v obchode drahšie
  onlyHere: number; // len v tomto obchode
  examples: string[]; // príklady rozdielnych cien
}

/** Odporúčanie: ≥ 90 % spoločných produktov má rovnakú cenu aj zľavu → obchod neprináša nič nové. */
export const SAME_SHARE_LIMIT = 0.9;

const nameKey = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function compareSister(shop: string, records: FeedRecord[], other: string, otherRecords: FeedRecord[]): SisterComparison {
  const byEan = new Map<string, FeedRecord>();
  const byName = new Map<string, FeedRecord>();
  for (const r of otherRecords) {
    if (r.ean) byEan.set(r.ean, r);
    byName.set(nameKey(r.name), r);
  }
  const res: SisterComparison = { shop, other, total: 0, common: 0, samePrice: 0, cheaper: 0, dearer: 0, onlyHere: 0, examples: [] };
  for (const r of records) {
    if (!r.name) continue;
    res.total++;
    const o = (r.ean && byEan.get(r.ean)) || byName.get(nameKey(r.name));
    if (!o) {
      res.onlyHere++;
      continue;
    }
    res.common++;
    const a = computePrices(r.sale, r.reg);
    const b = computePrices(o.sale, o.reg);
    if (Math.abs(a.price - b.price) < 0.005 && a.discount === b.discount) {
      res.samePrice++;
    } else {
      if (a.price < b.price) res.cheaper++;
      else res.dearer++;
      if (res.examples.length < 10) {
        res.examples.push(`${r.name.slice(0, 60)}: ${a.price.toFixed(2)} € (-${a.discount} %) × ${b.price.toFixed(2)} € (-${b.discount} %)`);
      }
    }
  }
  return res;
}

export function sisterVerdict(c: SisterComparison): string {
  if (c.common === 0) return `${c.shop} nemá s ${c.other} spoločné produkty – ponechať.`;
  const share = c.samePrice / c.common;
  const pct = Math.round(share * 100);
  return share >= SAME_SHARE_LIMIT
    ? `${pct} % spoločných produktov má rovnakú cenu aj zľavu ako ${c.other} – odporúčanie: VYRADIŤ ${c.shop}.`
    : `Len ${pct} % spoločných produktov má rovnakú cenu aj zľavu ako ${c.other} – odporúčanie: PONECHAŤ ${c.shop}.`;
}
