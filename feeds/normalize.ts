// Port pomocných funkcií z generate.py: ceny, mena, affiliate odkaz, kľúč značky.

export const DOGNET_CHID = 'pHNF5Pnw';

/** parse_price: ponechá číslice, čiarku a bodku, čiarku nahradí bodkou; neplatné = 0. */
export function parsePrice(val: string | null | undefined): number {
  if (!val) return 0;
  const clean = String(val).replace(/[^\d,.]/g, '').replace(/,/g, '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(clean) ? parseFloat(clean) : 0;
}

/** mena_z_textu */
export function currencyFromText(t: string | null | undefined): string {
  const u = (t ?? '').toUpperCase();
  if (u.includes('CZK') || u.includes('KČ') || u.trim() === 'KC') return 'CZK';
  if (u.includes('EUR') || u.includes('€')) return 'EUR';
  if (u.includes('PLN') || u.includes('ZŁ')) return 'PLN';
  if (u.includes('HUF')) return 'HUF';
  return '';
}

/** Zaokrúhlenie ako Python round() – pri presnej polovici na párne číslo. */
export function roundHalfEven(x: number): number {
  const r = Math.round(x);
  if (Math.abs(x % 1) === 0.5 && r % 2 !== 0) return r - 1;
  return r;
}

/** Akciová a pôvodná cena a zľava v % (logika z hlavnej slučky generate.py). */
export function computePrices(sale: number, reg: number): { price: number; oldPrice: number; discount: number } {
  let price: number;
  let oldPrice: number;
  if (sale > 0 && reg > sale) {
    price = sale;
    oldPrice = reg;
  } else if (sale > 0) {
    price = sale;
    oldPrice = 0;
  } else {
    price = reg;
    oldPrice = 0;
  }
  if (oldPrice > price) {
    return { price, oldPrice, discount: roundHalfEven(((oldPrice - price) / oldPrice) * 100) };
  }
  return { price, oldPrice: price, discount: 0 };
}

/** Ako Python urllib.parse.quote(s, safe=""). */
function quoteAll(s: string): string {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

/** odstran_cudzi_tracking: z odkazu Tradedoubler vytiahne cieľovú adresu obchodu. */
export function stripForeignTracking(productUrl: string): string {
  try {
    const u = new URL(productUrl);
    if (u.hostname.toLowerCase().includes('tradedoubler')) {
      for (const k of ['url', 'URL']) {
        const v = u.searchParams.get(k);
        if (v) {
          try {
            return decodeURIComponent(v);
          } catch {
            return v;
          }
        }
      }
    }
  } catch {
    // neplatná URL – ponechá sa
  }
  return productUrl;
}

/** Parametre, ktorými reklamné a affiliate siete sledujú klik. Parametre obchodu (variant, article_id) ostávajú. */
const TRACKING_PARAM = /^(utm_\w+|mtm_\w+|pk_\w+|gclid|gbraid|wbraid|dclid|fbclid|msclkid|ttclid|srsltid|tduid|cjevent|irclickid|awc|a_aid|a_bid|a_cid)$/i;

/** Priama adresa produktu v obchode: bez obalu affiliate siete (Dognet, Tradedoubler) a bez sledovacích parametrov. */
export function directUrl(productUrl: string): string {
  let url = productUrl.trim();
  try {
    const u = new URL(url);
    if (u.hostname === 'go.dognet.com') url = u.searchParams.get('url') ?? url;
  } catch {
    return url; // neplatná URL – ponechá sa
  }
  url = stripForeignTracking(url);
  // Skladá sa z pôvodného textu, aby sa nezmenil zápis ostatných parametrov.
  const [, base, query, hash = ''] = url.match(/^([^?#]*)(?:\?([^#]*))?(#.*)?$/) ?? [];
  if (!query) return url;
  const kept = query.split('&').filter((q) => q && !TRACKING_PARAM.test(q.split('=')[0]));
  return base + (kept.length ? `?${kept.join('&')}` : '') + hash;
}

/** make_aff_link */
export function makeAffLink(
  productUrl: string,
  chid = DOGNET_CHID,
  subId?: { param: string | null; value: string },
): string {
  if (productUrl.includes('go.dognet.com')) return productUrl;
  const sub = subId?.param ? `&${subId.param}=${encodeURIComponent(subId.value)}` : '';
  return `https://go.dognet.com/?chid=${chid}${sub}&url=${quoteAll(stripForeignTracking(productUrl))}`;
}

/** kluc_znacky: ASCII, malé písmená, len [a-z0-9]. */
export function brandKey(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Text bez HTML značiek a nadbytočných medzier, skrátený na max dĺžku. */
export function plainText(html: string, max = 1000): string {
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&') // najprv &amp; – clean_xml mení &nbsp; v CDATA na &amp;nbsp;
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > max * 0.8 ? cut.slice(0, lastSpace) : cut) + '…';
}
