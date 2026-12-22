import { sortOptions } from './sort-options';

/** Kľúč značky pre produkty bez značky (dnes „Iné“). */
export const OTHER_BRAND_KEY = 'ine';

export interface BrandCount {
  key: string;
  name: string;
  count: number;
}

/** Značky abecedne podľa názvu (slovenské radenie, bez ohľadu na veľkosť písmen), „Iné“ vždy na konci. */
export function sortBrands(brands: BrandCount[]): BrandCount[] {
  return sortOptions(brands, (b) => b.name, (b) => b.key === OTHER_BRAND_KEY);
}
