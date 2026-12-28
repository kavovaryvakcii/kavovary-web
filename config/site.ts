// Nastavenia webu, ktoré nie sú tajné (verejný repozitár).

/**
 * Adresa Google Apps Scriptu (webová aplikácia nad Google Tabuľkou majiteľa) – návod docs/GOOGLE-TABULKA.md.
 * Prázdna = web funguje bez štatistiky. Na skúšku sa dá prepísať premennou prostredia STATS_URL.
 */
export const STATS_URL: string =
  globalThis.process?.env?.STATS_URL ??
  'https://script.google.com/macros/s/AKfycbw4ZsUiwm0C-Pudu4jjNkGaTK04UHXRs1vaSJ8on1WnZpmuKhfwT5PhriCLrtVtyusCmw/exec';

/**
 * Provízie na celom webe. Jediný prepínač, nič iné sa pri zmene neupravuje (okrem údajov OPERATOR nižšie).
 *   'off' = režim merania: „Do obchodu“ vedie priamo do obchodu, reklama je vypnutá, texty hovoria, že web nemá provízie;
 *   'on'  = odkazy cez affiliate sieť, stránka /affiliate-odkazy/ a texty o províziách.
 * Premenná prostredia MONETIZATION slúži len na skúšku druhého režimu (testy), nasadenie ju nepoužíva.
 */
export const MONETIZATION: 'off' | 'on' = (globalThis.process?.env?.MONETIZATION ?? 'off') === 'on' ? 'on' : 'off';

/** Štatistika sa počíta za posledných N dní. */
export const STATS_DAYS = 30;

/** Číslo prechodov / nákupov sa pri produkte zobrazí až od tohto počtu. */
export const MIN_SHOWN = 3;

/**
 * Názov parametra Dognetu pre sub-ID (napr. 'data1'). Do odkazu sa pridá ID produktu, aby sa predaj
 * v Dognete dal priradiť ku konkrétnemu produktu. null = vypnuté, kým majiteľ neoverí názov v Dognete.
 */
export const DOGNET_SUBID_PARAM: string | null = null;

/** Variant vône v hlavičke (ukážka všetkých na UAT: /ukazka-vona/). */
export const AROMA_VARIANT: 'jemna' | 'vyrazna' | 'pomala' = 'jemna';

/** Ostrá doména – canonical a og:url vždy smerujú sem (aj z UAT). */
export const PROD_URL = 'https://kavovaryvakcii.sk';
/** Názov webu v titulkoch a štruktúrovaných dátach. */
export const SITE_NAME = 'kavovaryvakcii.sk';
export const CONTACT_EMAIL = 'info@kavovaryvakcii.sk';

export interface Operator {
  type: 'osoba' | 'podnikatel';
  name: string;
  address: string;
  ico: string;
  register: string;
  phone: string;
  supervisor: string;
  vatId: string;
}

/**
 * Prevádzkovateľ webu (stránka Kontakt a Ochrana osobných údajov).
 *   type 'osoba'      = fyzická osoba s nezárobkovým webom: povinné je meno, adresa a telefón sa ukážu len vyplnené;
 *   type 'podnikatel' = živnostník alebo firma: povinné údaje podľa § 4 zákona č. 22/2004 Z. z. (všetko okrem IČ DPH).
 * S MONETIZATION = 'on' musí byť 'podnikatel'. Prázdne povinné pole = na UAT sa ukáže označený zástupný text a produkčný build skončí chybou.
 * Čo kam patrí: docs/FAZA-9-NAVOD.md.
 */
export const OPERATOR: Operator = {
  type: 'osoba',
  /** Osoba: meno a priezvisko. Podnikateľ: obchodné meno firmy alebo živnostníka */
  name: 'Martin Salaga',
  /** Sídlo alebo miesto podnikania: ulica a číslo, PSČ, mesto */
  address: '',
  /** 8 číslic */
  ico: '',
  /** Označenie registra a číslo zápisu, napr. „Okresný úrad Nitra, číslo živnostenského registra 430-12345“ */
  register: '',
  /** Telefónne číslo (zákon ho vyžaduje popri e-maile), napr. „+421 900 000 000“ */
  phone: '',
  /** Orgán dozoru s adresou: inšpektorát Slovenskej obchodnej inšpekcie podľa sídla */
  supervisor: '',
  /** IČ DPH – len ak je prevádzkovateľ platiteľom DPH, inak nechať prázdne */
  vatId: '',
};

/**
 * Cloudflare Web Analytics (návštevnosť bez cookies): verejný kód merania (token), 32 znakov.
 * Prázdny = meranie vypnuté. Meria sa len ostrý web, nie UAT.
 */
export const CF_ANALYTICS_TOKEN: string = '4b54cc7e68d148e8830bdc30d03d9a45';

/** Návštevnosť pre stránku Inzercia (z Cloudflare), napr. { visits: 12000, period: 'marec 2027' }. null = nezobrazí sa. */
export const TRAFFIC: { visits: number; period: string } | null = null;
