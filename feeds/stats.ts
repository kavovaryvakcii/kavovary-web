// Štatistika prechodov a predajov z Google Apps Scriptu (tools/apps-script, docs/GOOGLE-TABULKA.md).
// Pri výpadku sa použije súhrn z predošlého nasadenia, aby čísla na webe nezmizli.

export interface Stats {
  generatedAt: string;
  days: number;
  /** ID produktu → počet prechodov do obchodu za `days` dní */
  clicks: Record<string, number>;
  /** ID produktu → počet predajov (sub-ID z Dognetu) za `days` dní */
  sales: Record<string, number>;
}

export const EMPTY_STATS: Stats = { generatedAt: '', days: 30, clicks: {}, sales: {} };

/** Overí tvar odpovede; neplatné hodnoty vynechá. */
export function parseStats(x: unknown): Stats | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const counts = (v: unknown): Record<string, number> => {
    const out: Record<string, number> = {};
    if (v && typeof v === 'object') {
      for (const [k, n] of Object.entries(v)) if (/^[0-9a-f]{12}$/.test(k) && Number.isInteger(n) && (n as number) > 0) out[k] = n as number;
    }
    return out;
  };
  if (typeof o.clicks !== 'object' || o.clicks === null) return null;
  return {
    generatedAt: typeof o.generatedAt === 'string' ? o.generatedAt : '',
    days: typeof o.days === 'number' ? o.days : 30,
    clicks: counts(o.clicks),
    sales: counts(o.sales),
  };
}

async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000), redirect: 'follow' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`odpoveď nie je JSON: ${describeHtml(text)}`);
  }
}

/** Krátky popis stránky HTML, ktorú vrátil Google namiesto dát (napr. prihlásenie alebo chyba skriptu). */
export function describeHtml(html: string): string {
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
  const body = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  return `stránka „${title || '(bez názvu)'}“ – ${body}`;
}

/** Súhrn z Apps Scriptu, inak z predošlého nasadenia, inak prázdny. */
export async function loadStats(
  statsUrl: string,
  siteUrl: string,
  log: (m: string) => void = console.log,
): Promise<{ stats: Stats; source: 'live' | 'previous' | 'none'; error?: string }> {
  let error: string | undefined;
  if (statsUrl) {
    try {
      const s = parseStats(await getJson(`${statsUrl}${statsUrl.includes('?') ? '&' : '?'}action=stats`));
      if (s) return { stats: s, source: 'live' };
      throw new Error('neplatná odpoveď');
    } catch (e) {
      error = (e as Error).message;
      log(`Štatistika z Google Tabuľky nie je dostupná (${error}) – skúšam predošlú.`);
    }
  }
  try {
    const s = parseStats(await getJson(`${siteUrl.replace(/\/$/, '')}/data/stats.json`));
    if (s) return { stats: s, source: 'previous', error };
  } catch {
    // ešte nebola nasadená
  }
  return { stats: EMPTY_STATS, source: 'none', error };
}
