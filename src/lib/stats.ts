// Prechody do obchodov a predaje pri produkte (dáta z npm run feeds → src/data/stats.live.json).
import type { RatingSummary, Stats } from '../../feeds/stats.ts';
import { MIN_SHOWN } from '../../config/site';
import { getTab } from '../../config/taxonomy';
import type { Product } from './products';

const live = import.meta.glob<{ default: Stats }>('../data/stats.live.json', { eager: true });
const stats: Stats | undefined = Object.values(live)[0]?.default;

/** Slovenské tvary: 1 prechod, 2–4 prechody, 5+ prechodov. */
export function plural(n: number, one: string, few: string, many: string): string {
  return n === 1 ? one : n >= 2 && n <= 4 ? few : many;
}

export interface Activity {
  kind: 'sales' | 'clicks';
  count: number;
  /** Krátky text na kartu */
  short: string;
  /** Veta na detail */
  long: string;
}

/** Čo ukázať pri produkte: predaje (ak ich je dosť), inak prechody do obchodu; menej ako MIN_SHOWN = nič. */
export function activityOf(p: Pick<Product, 'id'>, s: Stats | undefined = stats): Activity | null {
  if (!s) return null;
  const days = s.days || 30;
  const sales = s.sales[p.id] ?? 0;
  if (sales >= MIN_SHOWN) {
    return {
      kind: 'sales',
      count: sales,
      short: `🛒 ${sales} ${plural(sales, 'nákup', 'nákupy', 'nákupov')}`,
      long: `Cez nás ${plural(sales, 'kúpil', 'kúpili', 'kúpilo')} ${sales} ${plural(sales, 'človek', 'ľudia', 'ľudí')} za posledných ${days} dní`,
    };
  }
  const clicks = s.clicks[p.id] ?? 0;
  if (clicks >= MIN_SHOWN) {
    return {
      kind: 'clicks',
      count: clicks,
      short: `🔥 ${clicks}× do obchodu`,
      long: `${clicks} ${plural(clicks, 'prechod', 'prechody', 'prechodov')} do obchodu za posledných ${days} dní`,
    };
  }
  return null;
}

/** Kľúč pre hodnotenia: EAN (rovnaký produkt v rôznych obchodoch má spoločné hodnotenia), inak ID ponuky. */
export function ratingKey(p: Pick<Product, 'id' | 'ean'>): string {
  const ean = p.ean?.replace(/\D/g, '').replace(/^0+/, '');
  return ean && ean.length >= 8 && ean.length <= 14 ? `ean:${ean}` : p.id;
}

export interface Rating extends RatingSummary {
  /** Priemer zaokrúhlený na 1 desatinné miesto */
  avg: number;
}

export function ratingOf(p: Pick<Product, 'id' | 'ean'>, s: Stats | undefined = stats): Rating | null {
  const r = s?.ratings?.[ratingKey(p)];
  return r && r.count > 0 ? { ...r, avg: Math.round((r.sum / r.count) * 10) / 10 } : null;
}

/** Hviezdičky ako text (zaokrúhlené na celé): ★★★★☆ */
export const starsText = (avg: number) => '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));

export const formatAvg = (avg: number) => avg.toFixed(1).replace('.', ',');

/** Atribúty odkazu do obchodu, podľa ktorých skript odošle prechod (src/scripts/track.ts). */
export function trackAttrs(p: Product): Record<string, string | number> {
  return { 'data-pid': p.id, 'data-shop': p.shop, 'data-pname': p.name, 'data-price': p.price, 'data-discount': p.discount, 'data-pcat': getTab(p.category)?.name ?? '' };
}
