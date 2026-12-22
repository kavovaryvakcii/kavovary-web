import { describe, expect, it } from 'vitest';
import { sortBrands } from '../src/lib/brands-sort';

describe('sortBrands', () => {
  it('abecedne bez ohľadu na veľké písmená a diakritiku, „Iné“ na konci', () => {
    const sorted = sortBrands([
      { key: 'tchibo', name: 'Tchibo', count: 157 },
      { key: 'ine', name: 'Iné', count: 100 },
      { key: 'coffeein', name: 'COFFEEIN', count: 106 },
      { key: 'bialetti', name: 'Bialetti', count: 4 },
      { key: 'cafissimo', name: 'Cafissimo', count: 70 },
      { key: 'durgol', name: 'durgol', count: 3 },
      { key: 'eduscho', name: 'Eduscho', count: 30 },
    ]);
    expect(sorted.map((b) => b.key)).toEqual([
      'bialetti', 'cafissimo', 'coffeein', 'durgol', 'eduscho', 'tchibo', 'ine',
    ]);
  });

  it('nemení pôvodné pole', () => {
    const input = [
      { key: 'b', name: 'B', count: 1 },
      { key: 'a', name: 'A', count: 1 },
    ];
    sortBrands(input);
    expect(input[0].key).toBe('b');
  });
});
