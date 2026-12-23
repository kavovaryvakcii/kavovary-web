// Krátka veta pre stránky značiek a obchodov, generovaná z údajov (bez ručne písaného textu).
import { TABS } from '../../config/taxonomy';
import type { Product } from './products';
import { maxDiscount } from './seo';

const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/** „Tchibo: 84 akciových ponúk v kategóriách Káva a Kávovary, zľavy až 58 %.“ */
export function summaryLine(products: Product[], name: string): string {
  const n = products.length;
  const tabs = TABS.filter((t) => products.some((p) => p.category === t.key)).map((t) => t.name);
  const list = tabs.length > 1 ? `${tabs.slice(0, -1).join(', ')} a ${tabs.at(-1)}` : tabs[0] ?? '';
  const where = tabs.length ? ` ${plural(tabs.length, 'v kategórii', 'v kategóriách', 'v kategóriách')} ${list}` : '';
  const max = maxDiscount(products);
  return `${name}: ${n} ${plural(n, 'akciová ponuka', 'akciové ponuky', 'akciových ponúk')}${where}${max > 0 ? `, zľavy až ${max} %` : ''}.`;
}
