// Mapovanie kategórií z feedov na podkategórie webu (config/taxonomy.ts).
// Pravidlo: [kategória z feedu alebo jej začiatok po celých úrovniach, kľúč podkategórie].
// Platí najdlhšie zhodujúce sa pravidlo. "*" = všetko z obchodu.
// Oddeľovače ">" a "|" sú rovnocenné, veľké/malé písmená nehrajú rolu.
// Kategórie, ktoré tu nie sú, sa na webe NEZOBRAZIA – nájdeš ich v /reports/kategorie.txt.
// Typ produktu sa nikdy neurčuje zo slov v názve.

export type CategoryRule = [path: string, sub: string];

export const CATEGORY_MAP: Record<string, CategoryRule[]> = {
  'Coffeein.sk': [
    ['Čerstvo pražená zrnková káva', 'zrnkova-a-mleta'],
    ['Čerstvo pražená zrnková káva > Degustačné balenia káv', 'degustacne-sady'],
    ['Baristické pomôcky', 'baristicke-pomocky'],
    ['Mlynčeky na kávu', 'mlynceky'],
    ['Darčekové sety a šálky', 'salky'],
    ['Kávovary', 'rucna-ostatne'],
    ['Kávovary > French Press', 'french-press'],
    ['Kávovary > Kávovary na prípravu studenej kávy', 'cold-brew'],
    // filtre, servery a dózy k ručnej príprave
    ['Kávovary > Hario', 'baristicke-pomocky'],
    ['Kávovary > Aeropress', 'baristicke-pomocky'],
    ['Kávovary > Chemex', 'baristicke-pomocky'],
  ],
  'MilenialCafe.sk': [
    ['*', 'zrnkova-a-mleta'],
    ['Degustačná sada', 'degustacne-sady'],
    ['Degustačná sada kávy pre nových zákazníkov', 'degustacne-sady'],
  ],
  'Klarstein.sk': [
    ['Malé spotrebiče > Kávovary > Pákové kávovary', 'pakovy'],
    ['Malé spotrebiče > Kávovary > Automatické kávovary', 'automaticky'],
    ['Malé spotrebiče > Kávovary > Kávovary na prekvapkávanú kávu', 'prekvapkavany'],
    ['Malé spotrebiče > Kávovary > Kapsulové kávovary', 'kapsulovy'],
    ['Malé spotrebiče > Kávovary > Príslušenstvo ku kávovarom', 'prislusenstvo-ostatne'],
  ],
  '4Home.sk': [
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Espressa', 'pakovy'],
    // všeobecná kategória bez typu → Ostatné kávovary (typ sa z názvu nehádá)
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Kávovary', 'ine'],
    ['Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Príslušenstvo', 'prislusenstvo-ostatne'],
    // zmiešaná kategória (french pressy aj moka kanvičky)
    ['Kuchyňa a jedáleň > Čaje a káva > French pressy, moka kanvičky a džezvy', 'rucna-ostatne'],
    ['Kuchyňa a jedáleň > Čaje a káva > Mlynčeky na kávu', 'mlynceky'],
  ],
  'Tchibo.sk': [
    ['Roasted Coffee', 'zrnkova-a-mleta'],
    ['Roasted Coffee > Coffee Capsules', 'kapsuly'],
    ['Roasted Coffee > Instant Coffee', 'instantna'],
    ['Roasted Coffee > Coffee Sets', 'degustacne-sady'],
    ['Food, Beverages & Tobacco > Beverages > Coffee', 'zrnkova-a-mleta'],
    ['Machines & Brewers > Fully Automatic Coffee Machines', 'automaticky'],
    ['Machines & Brewers > Capsule Machines', 'kapsulovy'],
    ['Machines & Brewers > Filter Coffee Machines', 'prekvapkavany'],
    ['Machines & Brewers > Manual Brewers', 'rucna-ostatne'],
    ['Machines & Brewers > Manual Brewers > French Presses', 'french-press'],
    ['Machines & Brewers > Manual Brewers > Hand Filters', 'drippery'],
    ['Machines & Brewers > Manual Brewers > Espresso Makers', 'moka'],
    ['Machines & Brewers > Manual Brewers > Cold Brew Maker', 'cold-brew'],
    ['Accessories > Milk Frothers', 'napenovace'],
    ['Accessories > Milk Frothing Pitchers', 'napenovace'],
    ['Accessories > Coffee Grinders', 'mlynceky'],
    ['Accessories > Coffee Scales', 'baristicke-pomocky'],
    ['Accessories > Espresso Accessories', 'baristicke-pomocky'],
    ['Accessories > Cleaning & Descaling', 'cistenie'],
    ['Accessories > Coffee Storage', 'skladovanie'],
    ['Accessories > Coffee Tableware', 'salky'],
  ],
};

// Záložné mapovanie podľa Google kategórie (google_product_category) – spoločné pre všetky obchody.
// Použije sa len pri obchodoch s googleFallback: true (feeds/config.ts) a len keď nesedí žiadne
// pravidlo obchodu. Kľúč: číselné ID Google kategórie alebo jej celá cesta (alebo začiatok).
export const GOOGLE_MAP: CategoryRule[] = [
  ['736', 'ine'], // Coffee Makers & Espresso Machines
  ['Home & Garden > Kitchen & Dining > Kitchen Appliances > Coffee Makers & Espresso Machines', 'ine'],
  ['1868', 'zrnkova-a-mleta'], // Coffee
  ['Food, Beverages & Tobacco > Beverages > Coffee', 'zrnkova-a-mleta'],
];
