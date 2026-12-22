import { sortOptions } from './sort-options.ts';

export interface Subtype {
  key: string;
  /** Text vo výbere „Typ kávovaru“ */
  label: string;
  /** Text na karte produktu */
  cardName: string;
}

export const OTHER_SUBTYPE_KEY = 'ine';

/** Typy kávovarov. Poradie tu nehrá rolu – vo výbere sú abecedne, „Ostatné“ na konci. */
export const SUBTYPES: Subtype[] = [
  { key: 'automaticky', label: 'Automatické kávovary', cardName: 'Automatický kávovar' },
  { key: 'pakovy', label: 'Pákové kávovary', cardName: 'Pákový kávovar' },
  { key: 'kapsulovy', label: 'Kapsulové kávovary', cardName: 'Kapsulový kávovar' },
  { key: 'prekvapkavany', label: 'Prekvapkávacie kávovary', cardName: 'Prekvapkávací kávovar' },
  { key: OTHER_SUBTYPE_KEY, label: 'Ostatné kávovary', cardName: 'Kávovar' },
];

export const sortedSubtypes = (): Subtype[] => sortOptions(SUBTYPES, (s) => s.label, (s) => s.key === OTHER_SUBTYPE_KEY);

export const subtypeCardName = (key: string): string => SUBTYPES.find((s) => s.key === key)?.cardName ?? 'Kávovar';
