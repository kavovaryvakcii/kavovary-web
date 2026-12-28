// Reklamné pozície a kampane. Všetko je vypnuté, kým nie je inzerent (ADS_ENABLED).
// Reklama je obrázok s odkazom vložený pri builde: žiadny cudzí skript, žiadne sledovanie.
// Vypnutá alebo prázdna pozícia sa vôbec nevykreslí.
import type { Tab } from './taxonomy';

/** Hlavný vypínač bannerov aj sponzorovaných produktov. Platí len s MONETIZATION = 'on' (config/site.ts). */
export const ADS_ENABLED = false;

/** true = stránka /inzercia/ má odkaz v pätičke a indexuje sa. */
export const INZERCIA_PUBLIC = false;

export interface SlotInfo {
  name: string;
  place: string;
  /** Rozmer obrázka na širokej a úzkej obrazovke (px) */
  wide: [number, number];
  narrow: [number, number];
}

export const AD_SLOTS = {
  'header-strip': { name: 'Pás pod hlavičkou', place: 'hore na úvode, výpisoch a detailoch produktov', wide: [970, 90], narrow: [320, 100] },
  'category-top': { name: 'Nad výpisom', place: 'nad produktmi v kategórii alebo pri značke', wide: [728, 90], narrow: [320, 100] },
  'in-grid': { name: 'Medzi produktmi', place: 'vo výpise po každom 12. produkte, najviac 3× na stránke', wide: [300, 400], narrow: [300, 400] },
  'product-sidebar': { name: 'Detail produktu', place: 'na stránke produktu pod cenou a ponukami obchodov', wide: [300, 250], narrow: [300, 250] },
  footer: { name: 'Nad pätičkou', place: 'dole na úvode, výpisoch a detailoch produktov', wide: [728, 90], narrow: [320, 100] },
} satisfies Record<string, SlotInfo>;

export type SlotId = keyof typeof AD_SLOTS;

/** Reklama vo výpise: po každom N-tom produkte, najviac M na stránke. */
export const IN_GRID_EVERY = 12;
export const IN_GRID_MAX = 3;

/** Kde sa kampaň ukáže. Bez cieľa všade; inak stačí zhoda s jednou záložkou, podkategóriou alebo značkou. */
export interface AdTargets {
  tabs?: Tab[];
  subs?: string[];
  brands?: string[];
}

export interface Campaign {
  /** Krátke ID bez medzier – ide aj do utm_campaign */
  id: string;
  /** Zobrazí sa pri štítku „Reklama“ */
  advertiser: string;
  slot: SlotId;
  targets?: AdTargets;
  /** Obrázok v public/ads/, napr. „/ads/leto.webp“ */
  image: string;
  /** Obrázok pre úzku obrazovku (ak má pozícia iný rozmer) */
  imageNarrow?: string;
  alt: string;
  url: string;
  /** Prvý a posledný deň (vrátane), RRRR-MM-DD, slovenský čas */
  from: string;
  to: string;
}

export const CAMPAIGNS: Campaign[] = [];

/** Sponzorované produkty: pri predvolenom zoradení sú na začiatku výpisu so štítkom „Sponzorované“. */
export interface Sponsored {
  id: string;
  advertiser: string;
  /** ID produktov (atribút data-id karty) alebo kľúče značiek */
  products?: string[];
  brands?: string[];
  from: string;
  to: string;
}

export const SPONSORED: Sponsored[] = [];
