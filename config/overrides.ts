// Výnimky pre jednotlivé produkty, keď ich obchod zaradí do nesprávnej kategórie.
// Prednostne podľa ID produktu z feedu (ITEM_ID / g:id) – názov sa môže zmeniť, ID nie.
// Podľa názvu len vtedy, keď ID nepoznáme alebo má pravidlo platiť pre viac produktov.
// sub: kľúč podkategórie z config/taxonomy.ts, alebo null = produkt skryť.
// Neuplatnené výnimky (produkt z feedu zmizol) vypíše /reports/feedy.txt.

export interface Override {
  shop: string; // obchod alebo "*"
  id?: string;
  name?: string; // presný názov
  namePrefix?: string; // začiatok názvu
  sub: string | null;
  note?: string;
}

export const OVERRIDES: Override[] = [
  { shop: 'Coffeein.sk', namePrefix: 'Kniha ', sub: null, note: 'knihy nie sú príslušenstvo' },
  { shop: 'Coffeein.sk', id: '332', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - Cerrado' },
  { shop: 'Coffeein.sk', id: '608', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - BLEND' },
  { shop: 'Coffeein.sk', id: '609', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - STREDNÁ AMERIKA' },
  { shop: 'Coffeein.sk', id: '610', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - JUŽNÁ AMERIKA' },
  { shop: 'Coffeein.sk', id: '611', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - ÁZIA' },
  { shop: 'Coffeein.sk', id: '612', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou - AFRIKA' },
  { shop: 'Coffeein.sk', id: '776', sub: 'kava-ostatne', note: 'Darčekové balenie s kávou a medom' },
  { shop: 'Coffeein.sk', id: '390', sub: 'napenovace', note: 'Kanvička na mlieko ku káve Rhinowares (600 ml)' },
  { shop: 'Coffeein.sk', id: '809', sub: 'mlynceky', note: 'Hario mlynček na kávu Skerton N' },
  { shop: 'Coffeein.sk', id: '835', sub: 'zrnkova-a-mleta', note: 'Káva 200g Lásky' },
  { shop: 'Tchibo.sk', namePrefix: 'Tchibo - Môj diár', sub: null, note: 'diáre má Tchibo v Google kategórii Coffee' },
  // ID neznáme – produkt v čase prevodu (22. 12. 2026) vo feede nebol
  { shop: '4Home.sk', namePrefix: 'Lamart LT7092', sub: 'prislusenstvo-ostatne' },
];
