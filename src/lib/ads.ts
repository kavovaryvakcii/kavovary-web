// Výber reklám pre stránku. Nastavenie: config/ads.ts.
import { MONETIZATION } from '../../config/site';
import { ADS_ENABLED, AD_SLOTS, CAMPAIGNS, SPONSORED, type AdTargets, type Campaign, type SlotId, type Sponsored } from '../../config/ads';
import { SUBCATEGORIES, TABS } from '../../config/taxonomy';
import type { ListingItem } from './catalog';
import type { Product } from './products';
import { isUat } from './env';

/** Čo je na stránke: záložka, podkategória, značka. Prázdne = úvod a zmiešané výpisy. */
export interface AdContext {
  tab?: string;
  sub?: string;
  brand?: string;
}

type Period = { from: string; to: string };

/** Dnešný deň na Slovensku ako RRRR-MM-DD. */
export function slovakDay(now: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bratislava' }).format(now);
}

export function isRunning(p: Period, now: Date): boolean {
  const day = slovakDay(now);
  return p.from <= day && day <= p.to;
}

export function matches(targets: AdTargets | undefined, ctx: AdContext): boolean {
  const { tabs = [], subs = [], brands = [] } = targets ?? {};
  if (!tabs.length && !subs.length && !brands.length) return true;
  return (tabs as string[]).includes(ctx.tab ?? '') || subs.includes(ctx.sub ?? '') || brands.includes(ctx.brand ?? '');
}

export function pickCampaigns(list: Campaign[], slot: SlotId, ctx: AdContext, now: Date): Campaign[] {
  return list.filter((c) => c.slot === slot && isRunning(c, now) && matches(c.targets, ctx));
}

/** Cieľová adresa s UTM parametrami – kliky vidí inzerent vo svojej analytike. */
export function campaignUrl(c: Pick<Campaign, 'url' | 'id'>): string {
  const u = new URL(c.url);
  u.searchParams.set('utm_source', 'kavovaryvakcii');
  u.searchParams.set('utm_medium', 'banner');
  u.searchParams.set('utm_campaign', c.id);
  return u.href;
}

/** Sponzorované produkty na začiatok, ostatné poradie sa nemení. Variant zastupuje celú skupinu. */
export function pinSponsored(items: ListingItem[], list: Sponsored[], all: Product[], now: Date): (ListingItem & { sponsored: boolean })[] {
  const running = list.filter((s) => isRunning(s, now));
  const ids = new Set(running.flatMap((s) => s.products ?? []));
  const brands = new Set(running.flatMap((s) => s.brands ?? []));
  const group = (p: Product) => (p.groupId ? `${p.shop}|${p.groupId}` : p.id);
  const groups = new Set(all.filter((p) => ids.has(p.id)).map(group));
  const marked = items.map((i) => ({ ...i, sponsored: groups.has(group(i.product)) || brands.has(i.product.brandKey) }));
  return [...marked.filter((i) => i.sponsored), ...marked.filter((i) => !i.sponsored)];
}

const validDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

/** Chyby v zápise kampane (kontroluje test pri každom PR). */
export function campaignProblems(c: Campaign): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9-]+$/.test(c.id)) out.push('id: len malé písmená, číslice a pomlčky');
  if (!c.advertiser.trim()) out.push('chýba inzerent');
  if (!c.alt.trim()) out.push('chýba alt text');
  if (!/^https:\/\//.test(c.url)) out.push('url musí začínať https://');
  if (![c.image, c.imageNarrow].every((i) => i === undefined || i.startsWith('/ads/'))) out.push('obrázky patria do public/ads/');
  const slot = AD_SLOTS[c.slot];
  if (slot.wide[0] !== slot.narrow[0] && !c.imageNarrow) out.push('chýba obrázok pre úzku obrazovku');
  if (!validDay(c.from) || !validDay(c.to) || c.from > c.to) out.push('neplatný dátum od–do');
  for (const t of c.targets?.tabs ?? []) if (!TABS.some((x) => x.key === t)) out.push(`neznáma záložka ${t}`);
  for (const s of c.targets?.subs ?? []) if (!SUBCATEGORIES.some((x) => x.key === s)) out.push(`neznáma podkategória ${s}`);
  return out;
}

/** Skúšobné reklamy na každej pozícii: len UAT build s ADS_DEMO=1 (tests/ads.mjs). */
const demo = isUat && process.env.ADS_DEMO === '1';
const demoImage = (w: number, h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#efe2cf"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="18" fill="#5a2d0c">${w} × ${h}</text></svg>`)}`;
const demoCampaigns = (): Campaign[] =>
  (Object.keys(AD_SLOTS) as SlotId[]).map((slot) => ({
    id: `skuska-${slot}`,
    advertiser: 'Skúšobný inzerent',
    slot,
    image: demoImage(...(AD_SLOTS[slot].wide as [number, number])),
    imageNarrow: demoImage(...(AD_SLOTS[slot].narrow as [number, number])),
    alt: 'Skúšobná reklama',
    url: 'https://example.com/akcia?x=1',
    from: '2000-01-01',
    to: '2999-12-31',
  }));

/** Bez provízií (MONETIZATION = 'off') sa nezobrazí žiadna reklama, ani keď je kampaň zapnutá. */
export const adsAllowed = (enabled: boolean, monetization: 'off' | 'on' = MONETIZATION): boolean => enabled && monetization === 'on';
const showDemo = adsAllowed(demo);
const showAds = adsAllowed(ADS_ENABLED);
const campaigns: Campaign[] = showDemo ? demoCampaigns() : showAds ? CAMPAIGNS : [];
const sponsored: Sponsored[] = showDemo
  ? [{ id: 'skuska', advertiser: 'Skúšobný inzerent', brands: ['klarstein'], from: '2000-01-01', to: '2999-12-31' }]
  : showAds
    ? SPONSORED
    : [];
const now = new Date();

export const adsFor = (slot: SlotId, ctx: AdContext): Campaign[] => pickCampaigns(campaigns, slot, ctx, now);
export const withSponsored = (items: ListingItem[], all: Product[]) => pinSponsored(items, sponsored, all, now);
