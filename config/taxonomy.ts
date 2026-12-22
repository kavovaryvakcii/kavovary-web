// Strom kategórií webu: záložka → podkategórie.
// Nová podkategória = nový riadok tu + pravidlo v config/category-map.ts.
// Poradie tu nehrá rolu: vo výbere sú podkategórie abecedne, „Ostatné“ na konci.
// slug = časť adresy podstránky (fáza 5), bez diakritiky.

export type Tab = 'kavovary' | 'kava' | 'rucna' | 'prislusenstvo';

export interface TabNode {
  key: Tab;
  slug: string;
  name: string;
  /** Prvá položka výberu podkategórie */
  allLabel: string;
  /** Podkategória pre produkty, ktoré nemajú presnejšie zaradenie */
  otherKey: string;
}

export interface SubNode {
  /** Jedinečný kľúč (ukladá sa do dát a do data-subtype na karte) */
  key: string;
  tab: Tab;
  slug: string;
  /** Text vo výbere podkategórie */
  label: string;
  /** Text na karte produktu („Tchibo.sk • Kapsuly“) */
  cardName: string;
}

export const TABS: TabNode[] = [
  { key: 'kavovary', slug: 'kavovary', name: 'Kávovary', allLabel: 'Všetky typy kávovarov', otherKey: 'ine' },
  { key: 'kava', slug: 'kava', name: 'Káva', allLabel: 'Všetka káva', otherKey: 'kava-ostatne' },
  { key: 'rucna', slug: 'rucna-priprava', name: 'Ručná príprava', allLabel: 'Všetka ručná príprava', otherKey: 'rucna-ostatne' },
  { key: 'prislusenstvo', slug: 'prislusenstvo', name: 'Príslušenstvo', allLabel: 'Všetko príslušenstvo', otherKey: 'prislusenstvo-ostatne' },
];

const s = (tab: Tab, key: string, slug: string, label: string, cardName = label): SubNode => ({ tab, key, slug, label, cardName });

export const SUBCATEGORIES: SubNode[] = [
  // Kávovary (kľúče ostávajú z pôvodného webu)
  s('kavovary', 'automaticky', 'automaticke', 'Automatické kávovary', 'Automatický kávovar'),
  s('kavovary', 'kapsulovy', 'kapsulove', 'Kapsulové kávovary', 'Kapsulový kávovar'),
  s('kavovary', 'pakovy', 'pakove', 'Pákové kávovary', 'Pákový kávovar'),
  s('kavovary', 'prekvapkavany', 'prekvapkavacie', 'Prekvapkávacie kávovary', 'Prekvapkávací kávovar'),
  s('kavovary', 'ine', 'ostatne', 'Ostatné kávovary', 'Kávovar'),
  // Káva
  s('kava', 'degustacne-sady', 'degustacne-sady', 'Degustačné sady', 'Degustačná sada'),
  s('kava', 'instantna', 'instantna', 'Instantná káva'),
  s('kava', 'kapsuly', 'kapsuly', 'Kapsuly'),
  s('kava', 'zrnkova-a-mleta', 'zrnkova-a-mleta', 'Zrnková a mletá káva', 'Káva'),
  s('kava', 'kava-ostatne', 'ostatne', 'Ostatná káva', 'Káva'),
  // Ručná príprava
  s('rucna', 'cold-brew', 'cold-brew', 'Cold brew'),
  s('rucna', 'drippery', 'drippery-a-filtre', 'Drippery a ručné filtre', 'Dripper'),
  s('rucna', 'french-press', 'french-press', 'French press'),
  s('rucna', 'moka', 'moka-kanvicky', 'Moka kanvičky', 'Moka kanvička'),
  s('rucna', 'rucna-ostatne', 'ostatne', 'Ostatná ručná príprava', 'Ručná príprava'),
  // Príslušenstvo
  s('prislusenstvo', 'baristicke-pomocky', 'baristicke-pomocky', 'Baristické pomôcky', 'Baristická pomôcka'),
  s('prislusenstvo', 'cistenie', 'cistenie-a-odvapnenie', 'Čistenie a odvápnenie'),
  s('prislusenstvo', 'mlynceky', 'mlynceky', 'Mlynčeky', 'Mlynček'),
  s('prislusenstvo', 'napenovace', 'napenovace-mlieka', 'Napeňovače a kanvičky na mlieko', 'Napeňovanie mlieka'),
  s('prislusenstvo', 'skladovanie', 'skladovanie-kavy', 'Skladovanie kávy'),
  s('prislusenstvo', 'salky', 'salky-a-hrnceky', 'Šálky a hrnčeky', 'Šálky a hrnčeky'),
  s('prislusenstvo', 'prislusenstvo-ostatne', 'ostatne', 'Ostatné príslušenstvo', 'Príslušenstvo'),
];

const byKey = new Map(SUBCATEGORIES.map((n) => [n.key, n]));

export function getSub(key: string): SubNode | undefined {
  return byKey.get(key);
}

export function getTab(key: string): TabNode | undefined {
  return TABS.find((t) => t.key === key);
}
