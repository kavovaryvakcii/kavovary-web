import { describe, expect, it } from 'vitest';
import { formatDateTime, formatPrice, slugify } from '../src/lib/format';

describe('formatPrice', () => {
  it('dve desatinné miesta a €', () => {
    expect(formatPrice(29)).toBe('29.00 €');
    expect(formatPrice(1234.5)).toBe('1234.50 €');
  });
});

describe('slugify', () => {
  it('odstráni diakritiku a medzery', () => {
    expect(slugify('Pákové kávovary')).toBe('pakove-kavovary');
    expect(slugify("De'Longhi Magnifica S")).toBe('de-longhi-magnifica-s');
    expect(slugify('  Ručná príprava & káva  ')).toBe('rucna-priprava-kava');
  });
});

describe('formatDateTime', () => {
  it('slovenský čas dd.mm.rrrr hh:mm', () => {
    expect(formatDateTime(new Date('2026-12-22T07:14:00Z'))).toBe('22.12.2026 08:14');
    expect(formatDateTime(new Date('2026-07-01T05:03:00Z'))).toBe('01.07.2026 07:03');
  });
});
