import fixture from '../data/products.json';

// Živé dáta z feedov (npm run feeds) majú prednosť; inak testovacie dáta z dnešného webu.
const live = import.meta.glob<{ default: Product[] }>('../data/products.live.json', { eager: true });
const liveMeta = import.meta.glob<{ default: FeedMeta }>('../data/meta.json', { eager: true });

export interface Product {
  id: string;
  shop: string;
  name: string;
  /** Priama adresa produktu v obchode; odkaz na stránke tvorí shopHref (src/lib/shop-link.ts) */
  url: string;
  images: string[];
  brandKey: string;
  brandName: string;
  category: 'kavovary' | 'kava' | 'rucna' | 'prislusenstvo';
  subcategory: string;
  subcategoryName: string;
  price: number;
  oldPrice: number;
  discount: number;
  currency: 'EUR';
  /** Údaje z feedu (len pri živých dátach) */
  itemId?: string;
  ean?: string;
  mpn?: string;
  groupId?: string;
  feedCategory?: string;
  description?: string;
  params?: Record<string, string>;
}

export interface ShopMeta {
  shop: string;
  status: 'live' | 'test';
  ok: boolean;
  /** Čas posledného úspešného stiahnutia (ISO) */
  fetchedAt: string | null;
  /** fresh = stiahnuté teraz, previous = použité dáta z predošlého behu, failed = bez dát */
  source: 'fresh' | 'previous' | 'failed';
  items: number;
  products: number;
  error?: string;
}

export interface FeedMeta {
  generatedAt: string;
  total: number;
  shops: ShopMeta[];
}

const liveData = Object.values(live)[0]?.default;
export const products: Product[] = liveData ?? (fixture as Product[]);
export const meta: FeedMeta | null = liveData ? (Object.values(liveMeta)[0]?.default ?? null) : null;
/** Čas poslednej aktualizácie dát (pri testovacích dátach čas buildu). */
export const updatedAt: Date = meta ? new Date(meta.generatedAt) : new Date();

export const CATEGORY_ICONS: Record<Product['category'], string> = {
  kavovary: '☕',
  kava: '🫘',
  prislusenstvo: '🛠️',
  rucna: '🫖',
};

/** Zoradenie podľa zľavy zostupne (ako generate.py). */
export function byDiscount(list: Product[]): Product[] {
  return [...list].sort((a, b) => b.discount - a.discount);
}
