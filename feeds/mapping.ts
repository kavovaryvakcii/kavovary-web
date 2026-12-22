// Mapovanie kategórií z feedov na záložky webu – prenesené 1:1 z mapovanie.py.
// Pravidlo: [kategória z feedu alebo jej začiatok, záložka, typ kávovaru].
// Záložky: "kavovary", "kava", "prislusenstvo", "rucna".
// Typ kávovaru: "automaticky", "pakovy", "kapsulovy", "prekvapkavany" alebo "auto".
// "auto" už neznamená hádanie zo slov v názve: produkt ide do "ine" (Ostatné kávovary).
// Platí najdlhšie zhodujúce sa pravidlo. "*" = všetko z obchodu.
// Kategórie, ktoré tu nie sú, sa na webe NEZOBRAZIA a nájdeš ich v reports/kategorie.txt.
// Vo fáze 4 to nahradí nová taxonómia (config/category-map.ts).

export type Tab = 'kavovary' | 'kava' | 'prislusenstvo' | 'rucna';
export type Rule = [path: string, tab: Tab, subtype: string | null];

export const MAPA: Record<string, Rule[]> = {
  'Coffeein.sk': [
    ['Čerstvo pražená zrnková káva', 'kava', null],
    ['Baristické pomôcky', 'prislusenstvo', null],
    ['Mlynčeky na kávu', 'prislusenstvo', null],
    ['Darčekové sety a šálky', 'prislusenstvo', null],
    ['Kávovary', 'rucna', null],
    ['Kávovary > Hario', 'prislusenstvo', null],
    ['Kávovary > Aeropress', 'prislusenstvo', null],
    ['Kávovary > Chemex', 'prislusenstvo', null],
  ],
  'MilenialCafe.sk': [['*', 'kava', null]],
  'Klarstein.sk': [
    ['Malé spotrebiče > Kávovary > Pákové kávovary', 'kavovary', 'pakovy'],
    ['Malé spotrebiče > Kávovary > Automatické kávovary', 'kavovary', 'automaticky'],
    ['Malé spotrebiče > Kávovary > Kávovary na prekvapkávanú kávu', 'kavovary', 'prekvapkavany'],
    ['Malé spotrebiče > Kávovary > Kapsulové kávovary', 'kavovary', 'kapsulovy'],
    ['Malé spotrebiče > Kávovary > Príslušenstvo ku kávovarom', 'prislusenstvo', null],
  ],
  '4Home.sk': [
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Espressa', 'kavovary', 'pakovy'],
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Kávovary', 'kavovary', 'auto'],
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Príslušenstvo', 'prislusenstvo', null],
    ['Kuchyňa a jedáleň > Čaje a káva > French pressy, moka kanvičky a džezvy', 'rucna', null],
    ['Kuchyňa a jedáleň > Čaje a káva > Mlynčeky na kávu', 'prislusenstvo', null],
  ],
  'Electronic-star.sk': [],
  'Tchibo.sk': [
    ['Roasted Coffee', 'kava', null],
    ['Food, Beverages & Tobacco > Beverages > Coffee', 'kava', null],
    ['Machines & Brewers > Fully Automatic Coffee Machines', 'kavovary', 'automaticky'],
    ['Machines & Brewers > Capsule Machines', 'kavovary', 'kapsulovy'],
    ['Machines & Brewers > Filter Coffee Machines', 'kavovary', 'prekvapkavany'],
    ['Machines & Brewers > Manual Brewers', 'rucna', null],
    ['Accessories > Milk Frothers', 'prislusenstvo', null],
    ['Accessories > Milk Frothing Pitchers', 'prislusenstvo', null],
    ['Accessories > Coffee Grinders', 'prislusenstvo', null],
    ['Accessories > Coffee Scales', 'prislusenstvo', null],
    ['Accessories > Espresso Accessories', 'prislusenstvo', null],
    ['Accessories > Cleaning & Descaling', 'prislusenstvo', null],
    ['Accessories > Coffee Storage', 'prislusenstvo', null],
    ['Accessories > Coffee Tableware', 'prislusenstvo', null],
  ],
};

// Výnimky pre jednotlivé produkty (keď obchod zaradí produkt do nesprávnej kategórie).
// [obchod alebo "*", "presne" alebo "zaciatok", text z názvu, záložka alebo null = skryť, typ kávovaru]
// Vo fáze 4 sa prevedú na kľúč obchod + ID produktu.
export type Override = [shop: string, mode: 'presne' | 'zaciatok', text: string, tab: Tab | null, subtype: string | null];

export const PREPISY: Override[] = [
  ['4Home.sk', 'zaciatok', 'Lamart LT7092', 'prislusenstvo', null],
  ['Coffeein.sk', 'zaciatok', 'Kniha ', null, null],
  ['Coffeein.sk', 'zaciatok', 'Darčekové balenie s kávou', 'kava', null],
  ['Coffeein.sk', 'presne', 'Kanvička na mlieko ku káve Rhinowares (600 ml)', 'prislusenstvo', null],
  ['Coffeein.sk', 'presne', 'Hario mlynček na kávu Skerton N', 'prislusenstvo', null],
  ['Coffeein.sk', 'presne', 'Káva 200g Lásky', 'kava', null],
];
