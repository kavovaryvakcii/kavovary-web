/** Kľúč značky pre produkty bez značky (dnes „Iné“). */
export const OTHER_BRAND_KEY = 'ine';

export interface BrandCount {
  key: string;
  name: string;
  count: number;
}

/** Značky abecedne podľa názvu (slovenské radenie, bez ohľadu na veľkosť písmen), „Iné“ vždy na konci. */
export function sortBrands(brands: BrandCount[]): BrandCount[] {
  return [...brands].sort((a, b) => {
    if (a.key === OTHER_BRAND_KEY) return 1;
    if (b.key === OTHER_BRAND_KEY) return -1;
    return a.name.localeCompare(b.name, 'sk', { sensitivity: 'base' });
  });
}
