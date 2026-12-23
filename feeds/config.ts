// Zoznam obchodov a ich feedov.
//
// NOVÝ OBCHOD = nový riadok tu + pravidlá kategórií v config/category-map.ts.
// Postup:
//   1. pridaj obchod so status: 'test' – feed sa stiahne a spracuje, ale na webe sa nezobrazí;
//   2. po behu pozri https://uat.kavovaryvakcii.sk/reports/kategorie.txt (kategórie z feedu)
//      a doplň pravidlá do config/category-map.ts;
//   3. keď produkty vyzerajú dobre, zmeň status na 'live'.
// Adresy sa skúšajú po poradí, kým jedna nefunguje.
// Podrobný postup pre majiteľa: docs/NOVY-FEED.md
import type { Tab } from '../config/taxonomy.ts';

export interface ShopConfig {
  shop: string;
  urls: string[];
  /** live = zobrazuje sa na webe; test = len spracovanie a report */
  status: 'live' | 'test';
  /** Na porovnanie cien s iným obchodom (napr. Electronic-star.sk × Klarstein.sk). */
  compareWith?: string;
  /** Značka pre produkty, pri ktorých ju feed neuvádza (voliteľne len v niektorých záložkách). */
  defaultBrand?: { name: string; tabs?: Tab[] };
  /** Zaradiť aj podľa Google kategórie, keď nesedí žiadne pravidlo obchodu (config/category-map.ts, GOOGLE_MAP). */
  googleFallback?: boolean;
  /**
   * Obrázky ukladať na náš web (feeds/images.ts). Zapnúť, ak server obchodu pri obrázkoch nastavuje cookies –
   * kontrola: docs/FAZA-9-NAVOD.md, časť 3.
   */
  localImages?: boolean;
}

/** Najviac produktov z jedného obchodu (ako v generate.py). */
export const SHOP_LIMIT = 2000;

/** Produkty za túto cenu a lacnejšie sa nezobrazujú (vzorky, drobnosti). */
export const MIN_PRICE = 4;

export const SHOPS: ShopConfig[] = [
  {
    shop: 'Coffeein.sk',
    status: 'live',
    defaultBrand: { name: 'COFFEEIN', tabs: ['kava'] }, // vlastná pražiareň; príslušenstvo je od rôznych výrobcov
    urls: ['https://www.coffeein.sk/gm-products.xml', 'https://coffeein.sk/gm-products.xml'],
  },
  {
    shop: 'MilenialCafe.sk',
    status: 'live',
    defaultBrand: { name: 'Milenial Cafe' },
    urls: [
      'https://www.milenialcafe.sk/heureka/export/products.xml',
      'https://www.milenialcafe.sk/google/export/products.xml',
    ],
  },
  {
    shop: 'Klarstein.sk',
    status: 'live',
    urls: [
      'https://bbg-sk-edge.northeurope.cloudapp.azure.com/feeds/data/google/xml_google_klarstein_sk_SK.xml',
      'https://feeds.mergado.com/klarstein-sk-sk-klarstein-dognet-1cf9ab7c340088de294a3ccf180f2b4f.xml',
    ],
  },
  { shop: '4Home.sk', status: 'live', urls: ['https://www.4home.sk/export/google-products.xml'] },
  {
    shop: 'Tchibo.sk',
    status: 'live',
    localImages: true, // www.tchibo.sk nastavuje cookies pri každom obrázku (kontrola 23. 12. 2026)
    urls: ['https://transport.productsup.io/874b47b9e243ab3f3895/channel/656354/dognet_general_gcm.xml'],
  },
  // Vyradené:
  // - Allegro.sk (nič neprinášal) a DeLonghi.com (český trh) – rozhodnutie majiteľa;
  // - Electronic-star.sk – 22. 12. 2026 malo 99 % spoločných produktov rovnakú cenu aj zľavu
  //   ako Klarstein.sk (pravidlo majiteľa: ponechať len pri iných cenách alebo akciách).
  //   Nový obchod, ktorý môže byť kópiou iného, sa pridáva s compareWith – report feedy.txt
  //   potom ukáže porovnanie cien a odporúčanie.
];
