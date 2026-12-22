import data from '../data/products.json';

export interface Product {
  id: string;
  shop: string;
  name: string;
  affUrl: string;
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
}

export const products = data as Product[];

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
