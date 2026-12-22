// Výber produktov na porovnanie – drží sa v sessionStorage, takže prežije prechod medzi podstránkami
// a zanikne zatvorením karty prehliadača. Nič sa neposiela von.

export const COMPARE_KEY = 'kvv-porovnanie';
export const MAX_COMPARE = 3;

export interface CompareItem {
  id: string;
  name: string;
  shop: string;
  price: string; // text „79.99 €“
  old: string; // pôvodná cena alebo ''
  badge: string; // „−25 % · −40 €“ alebo ''
  img: string;
  href: string; // detail produktu
  aff: string; // odkaz do obchodu
  track: Record<string, string>; // data-* pre štatistiku prechodov
}

export type AddResult = 'added' | 'exists' | 'full';

export function addItem(list: CompareItem[], item: CompareItem, max = MAX_COMPARE): { list: CompareItem[]; result: AddResult } {
  if (list.some((i) => i.id === item.id)) return { list, result: 'exists' };
  if (list.length >= max) return { list, result: 'full' };
  return { list: [...list, item], result: 'added' };
}

export function removeItem(list: CompareItem[], id: string): CompareItem[] {
  return list.filter((i) => i.id !== id);
}

const str = (v: unknown, max = 600): string => (typeof v === 'string' ? v.slice(0, max) : '');

/** Načíta uložený výber; poškodené alebo cudzie údaje zahodí. */
export function parseStored(raw: string | null): CompareItem[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: CompareItem[] = [];
  for (const d of data) {
    if (!d || typeof d !== 'object') continue;
    const o = d as Record<string, unknown>;
    const id = str(o.id, 80);
    const name = str(o.name, 300);
    if (!id || !name || out.some((i) => i.id === id)) continue;
    const track: Record<string, string> = {};
    if (o.track && typeof o.track === 'object') {
      for (const [k, v] of Object.entries(o.track as Record<string, unknown>)) {
        if (/^[a-z]{2,12}$/.test(k) && typeof v === 'string') track[k] = v.slice(0, 300);
      }
    }
    const url = (v: unknown) => {
      const s = str(v, 2000);
      return /^(https?:\/\/|\/)/.test(s) ? s : '';
    };
    out.push({ id, name, shop: str(o.shop, 80), price: str(o.price, 30), old: str(o.old, 30), badge: str(o.badge, 40), img: url(o.img), href: url(o.href), aff: url(o.aff), track });
    if (out.length >= MAX_COMPARE) break;
  }
  return out;
}
