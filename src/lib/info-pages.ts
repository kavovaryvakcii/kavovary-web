// Informačné a právne stránky: pätička, sitemap a meta robots používajú tento jeden zoznam.
import { INZERCIA_PUBLIC } from '../../config/ads';
import { MONETIZATION } from '../../config/site';

const monetized = MONETIZATION === 'on';

export interface InfoPage {
  path: string;
  label: string;
  /** Dátum poslednej zmeny textu (RRRR-MM-DD) – zobrazí sa na stránke a ide do sitemap */
  updated: string;
  /** Odkaz v pätičke, sitemap a indexovanie */
  public: boolean;
}

export const INFO_PAGES = {
  about: { path: '/o-nas/', label: 'O nás', updated: '2026-12-28', public: true },
  contact: { path: '/kontakt/', label: 'Kontakt', updated: '2026-12-28', public: true },
  terms: { path: '/podmienky-pouzivania/', label: 'Podmienky používania', updated: '2026-12-28', public: true },
  // Bez provízií sa stránka vôbec negeneruje (src/pages/affiliate-odkazy/)
  affiliate: { path: '/affiliate-odkazy/', label: 'Affiliate odkazy', updated: '2026-12-28', public: monetized },
  privacy: { path: '/ochrana-osobnych-udajov/', label: 'Ochrana osobných údajov', updated: '2026-12-28', public: true },
  cookies: { path: '/cookies/', label: 'Cookies', updated: '2026-12-28', public: true },
  ads: { path: '/inzercia/', label: 'Inzercia', updated: '2026-12-23', public: INZERCIA_PUBLIC && monetized },
  // Odkaz má v pätičke vlastný (otvára okno), neindexuje sa
  feedback: { path: '/spatna-vazba/', label: 'Spätná väzba', updated: '2026-12-23', public: false },
} satisfies Record<string, InfoPage>;

export const publicInfoPages: InfoPage[] = Object.values(INFO_PAGES).filter((p) => p.public);
