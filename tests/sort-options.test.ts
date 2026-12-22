import { describe, expect, it } from 'vitest';
import { sortedSubtypes } from '../src/lib/subtypes';

describe('typy kávovarov', () => {
  it('abecedne, „Ostatné“ na konci', () => {
    expect(sortedSubtypes().map((s) => s.label)).toEqual([
      'Automatické kávovary', 'Kapsulové kávovary', 'Pákové kávovary', 'Prekvapkávacie kávovary', 'Ostatné kávovary',
    ]);
  });
});
