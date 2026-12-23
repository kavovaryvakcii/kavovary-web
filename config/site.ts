// Nastavenia webu, ktoré nie sú tajné (verejný repozitár).

/**
 * Adresa Google Apps Scriptu (webová aplikácia nad Google Tabuľkou majiteľa) – návod docs/GOOGLE-TABULKA.md.
 * Prázdna = web funguje bez štatistiky. Na skúšku sa dá prepísať premennou prostredia STATS_URL.
 */
export const STATS_URL: string =
  globalThis.process?.env?.STATS_URL ??
  'https://script.google.com/macros/s/AKfycbw4ZsUiwm0C-Pudu4jjNkGaTK04UHXRs1vaSJ8on1WnZpmuKhfwT5PhriCLrtVtyusCmw/exec';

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
