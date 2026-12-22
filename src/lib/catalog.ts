// Výbery produktov pre podstránky: adresy, varianty, rovnaké ponuky v iných obchodoch, počty.
import { SUBCATEGORIES, TABS, type SubNode, type TabNode } from '../../config/taxonomy';
import { slugify } from './format';
import { byDiscount, products as allProducts, type Product } from './products';
import { sortOptions } from './sort-options';

/** Najmenší počet produktov pre stránku kombinácie podkategória + značka. */
export const MIN_SUB_BRAND = 5;
/** Detail sa indexuje, len ak má produkt dosť vlastného obsahu. */
export const MIN_DESCRIPTION_FOR_INDEX = 200;

export const shopSlug = (shop: string): string => slugify(shop.replace(/\.(sk|cz|com|eu)$/i, ''));

/** Adresa detailu: názov (najviac 60 znakov) + obchod + 6 znakov z ID (ID sa nemení so zmenou ceny ani názvu). */
export function productSlug(p: Pick<Product, 'name' | 'shop' | 'id'>): string {
  const name = slugify(p.name).slice(0, 60).replace(/-+$/, '') || 'produkt';
  return `${name}-${shopSlug(p.shop)}-${p.id.slice(0, 6)}`;
}

export const productUrl = (p: Pick<Product, 'name' | 'shop' | 'id'>) => `/produkt/${productSlug(p)}/`;

/** Kľúč rovnakého produktu v rôznych obchodoch: EAN, inak značka + kód výrobcu. Podľa názvu sa nepáruje. */
export function matchKey(p: Pick<Product, 'ean' | 'mpn' | 'brandKey'>): string | null {
  const ean = p.ean?.replace(/\D/g, '').replace(/^0+/, '');
  if (ean && ean.length >= 8) return `ean:${ean}`;
  const mpn = p.mpn?.trim().toLowerCase();
  if (mpn && p.brandKey && p.brandKey !== 'ine') return `mpn:${p.brandKey}:${mpn}`;
  return null;
}

export interface ListingItem {
  product: Product;
  /** Počet ďalších variantov toho istého produktu v obchode (farby, hmotnosti) */
  moreVariants: number;
  /** Počet obchodov, ktoré produkt predávajú (1 = len tento) */
  shopCount: number;
}

export class Catalog {
  readonly products: Product[];
  private readonly offersByKey = new Map<string, Product[]>();
  private readonly variantsByGroup = new Map<string, Product[]>();

  constructor(products: Product[]) {
    this.products = byDiscount(products);
    for (const p of this.products) {
      const k = matchKey(p);
      if (k) push(this.offersByKey, k, p);
      if (p.groupId) push(this.variantsByGroup, `${p.shop}|${p.groupId}`, p);
    }
  }

  /** Všetky ponuky toho istého produktu (vrátane tohto), od najlacnejšej; z každého obchodu najlacnejšia. */
  offers(p: Product): Product[] {
    const k = matchKey(p);
    const list = k ? this.offersByKey.get(k) ?? [p] : [p];
    const bestPerShop = new Map<string, Product>();
    for (const o of [...list].sort((a, b) => a.price - b.price)) if (!bestPerShop.has(o.shop)) bestPerShop.set(o.shop, o);
    if (!bestPerShop.has(p.shop) || bestPerShop.get(p.shop) !== p) bestPerShop.set(p.shop, p);
    return [...bestPerShop.values()].sort((a, b) => a.price - b.price);
  }

  /** Ostatné varianty v tom istom obchode (bez tohto produktu), od najlacnejšieho. */
  variants(p: Product): Product[] {
    if (!p.groupId) return [];
    return (this.variantsByGroup.get(`${p.shop}|${p.groupId}`) ?? []).filter((v) => v !== p).sort((a, b) => a.price - b.price);
  }

  /** Karty pre výpis: za skupinu variantov jedna karta (najväčšia zľava, pri zhode nižšia cena). */
  listing(list: Product[]): ListingItem[] {
    const groups = new Map<string, Product[]>();
    const order: string[] = [];
    for (const p of byDiscount(list)) {
      const k = p.groupId ? `${p.shop}|${p.groupId}` : `id|${p.id}`;
      if (!groups.has(k)) {
        groups.set(k, []);
        order.push(k);
      }
      groups.get(k)!.push(p);
    }
    return order.map((k) => {
      const g = groups.get(k)!;
      const best = [...g].sort((a, b) => b.discount - a.discount || a.price - b.price)[0];
      return { product: best, moreVariants: g.length - 1, shopCount: this.offers(best).length };
    });
  }

  byTab(tab: TabNode['key']): Product[] {
    return this.products.filter((p) => p.category === tab);
  }

  bySub(sub: string): Product[] {
    return this.products.filter((p) => p.subcategory === sub);
  }

  /** Neprázdne záložky. */
  tabs(): (TabNode & { count: number })[] {
    return TABS.map((t) => ({ ...t, count: this.byTab(t.key).length })).filter((t) => t.count > 0);
  }

  /** Neprázdne podkategórie záložky: abecedne, „Ostatné“ na konci. */
  subs(tab: TabNode): (SubNode & { count: number })[] {
    const list = SUBCATEGORIES.filter((n) => n.tab === tab.key)
      .map((n) => ({ ...n, count: this.bySub(n.key).length }))
      .filter((n) => n.count > 0);
    return sortOptions(list, (n) => n.label, (n) => n.key === tab.otherKey);
  }

  /** Značky s počtom produktov, abecedne, „Iné“ na konci. */
  brands(list: Product[] = this.products): { key: string; name: string; slug: string; count: number }[] {
    const m = new Map<string, { key: string; name: string; slug: string; count: number }>();
    for (const p of list) {
      const e = m.get(p.brandKey) ?? { key: p.brandKey, name: p.brandName, slug: p.brandKey, count: 0 };
      e.count++;
      m.set(p.brandKey, e);
    }
    return sortOptions([...m.values()], (b) => b.name, (b) => b.key === 'ine');
  }

  shops(): { name: string; slug: string; count: number }[] {
    const m = new Map<string, number>();
    for (const p of this.products) m.set(p.shop, (m.get(p.shop) ?? 0) + 1);
    return sortOptions(
      [...m].map(([name, count]) => ({ name, slug: shopSlug(name), count })),
      (s) => s.name,
      () => false,
    );
  }

  /** Najväčšie zľavy v podkategórii okrem produktu a jeho variantov. */
  related(p: Product, n = 6): Product[] {
    return this.listing(this.bySub(p.subcategory).filter((x) => x !== p && !(p.groupId && x.shop === p.shop && x.groupId === p.groupId)))
      .slice(0, n)
      .map((i) => i.product);
  }
}

function push<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}

export const isIndexable = (p: Product): boolean =>
  (p.description?.length ?? 0) >= MIN_DESCRIPTION_FOR_INDEX || Object.keys(p.params ?? {}).length > 0;

export const catalog = new Catalog(allProducts);
