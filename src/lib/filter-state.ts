// Stav filtra v adrese stránky (zdieľateľné odkazy, návrat „Späť“):
// ?kategoria=kava&typ=kapsuly&znacka=tchibo,bialetti&cena=150&zoradit=cena-vzostupne&q=barista
// Predvolené hodnoty sa do adresy nepíšu; neznáme hodnoty sa pri čítaní ignorujú.

export type SortKey = 'discount-desc' | 'price-asc' | 'price-desc';

export interface FilterState {
  category: string; // 'all' alebo kľúč záložky
  sub: string; // 'all' alebo kľúč podkategórie
  brands: string[];
  price: number | null; // cenový limit v €, null = všetky ceny
  sort: SortKey;
  q: string;
}

export const PRICE_LIMITS = [30, 150, 400, 800] as const;
const SORT_TO_URL: Record<Exclude<SortKey, 'discount-desc'>, string> = {
  'price-asc': 'cena-vzostupne',
  'price-desc': 'cena-zostupne',
};
const KEY_RE = /^[a-z0-9-]{1,60}$/;
const MAX_Q = 100;
const MAX_BRANDS = 50;

export const emptyState = (): FilterState => ({ category: 'all', sub: 'all', brands: [], price: null, sort: 'discount-desc', q: '' });

export function parseFilterState(search: string): FilterState {
  const s = emptyState();
  const params = new URLSearchParams(search);
  const kat = params.get('kategoria');
  if (kat && KEY_RE.test(kat)) s.category = kat;
  const typ = params.get('typ');
  if (typ && KEY_RE.test(typ) && s.category !== 'all') s.sub = typ;
  const znacka = params.get('znacka');
  if (znacka) {
    s.brands = [...new Set(znacka.split(',').map((b) => b.trim()).filter((b) => KEY_RE.test(b)))].slice(0, MAX_BRANDS);
  }
  const cena = Number(params.get('cena'));
  if ((PRICE_LIMITS as readonly number[]).includes(cena)) s.price = cena;
  const zoradit = params.get('zoradit');
  for (const [key, val] of Object.entries(SORT_TO_URL)) if (val === zoradit) s.sort = key as SortKey;
  s.q = (params.get('q') ?? '').trim().slice(0, MAX_Q);
  return s;
}

/** Vráti „?…“ alebo prázdny reťazec. Čiarky medzi značkami ostávajú čitateľné. */
export function serializeFilterState(s: FilterState): string {
  const parts: string[] = [];
  const enc = encodeURIComponent;
  if (s.category !== 'all') parts.push(`kategoria=${enc(s.category)}`);
  if (s.category !== 'all' && s.sub !== 'all') parts.push(`typ=${enc(s.sub)}`);
  if (s.brands.length) parts.push(`znacka=${s.brands.map(enc).join(',')}`);
  if (s.price !== null) parts.push(`cena=${s.price}`);
  if (s.sort !== 'discount-desc') parts.push(`zoradit=${SORT_TO_URL[s.sort]}`);
  const q = s.q.trim();
  if (q) parts.push(`q=${enc(q.slice(0, MAX_Q))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}
