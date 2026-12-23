// Štruktúrované dáta (schema.org, JSON-LD). Hodnotenia návštevníkov sa sem zámerne nedávajú
// (nie sú overené nákupom – rozhodnutie z fázy 5D).
import { CONTACT_EMAIL, PROD_URL, SITE_NAME } from '../../config/site';
import { absoluteUrl } from './seo';

type Json = Record<string, unknown>;

/** JSON pre <script type="application/ld+json">: „</“ sa nesmie objaviť (texty z feedov). */
export function jsonLdString(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function websiteLd(): Json[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${PROD_URL}/`,
      inLanguage: 'sk',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${PROD_URL}/hladat/?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${PROD_URL}/`,
      logo: `${PROD_URL}/favicon.svg`,
      email: CONTACT_EMAIL,
    },
  ];
}

/** Omrvinky: Úvod + položky (posledná bez odkazu = aktuálna stránka). */
export function breadcrumbLd(items: { label: string; href?: string }[], currentPath: string): Json {
  // Medzičlánok bez vlastnej stránky sa vynechá (Google vyžaduje adresu pri každom okrem posledného).
  const all = [{ label: 'Úvod', href: '/' }, ...items.filter((i, n) => i.href || n === items.length - 1)];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((i, n) => ({
      '@type': 'ListItem',
      position: n + 1,
      name: i.label,
      item: absoluteUrl(i.href ?? currentPath),
    })),
  };
}

export function itemListLd(paths: string[], max = 50): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: paths.slice(0, max).map((p, n) => ({ '@type': 'ListItem', position: n + 1, url: absoluteUrl(p) })),
  };
}

export interface LdOffer {
  shop: string;
  price: number;
  url: string;
}

export interface LdProduct {
  name: string;
  path: string;
  images: string[];
  brand?: string;
  ean?: string;
  mpn?: string;
  description?: string;
  offers: LdOffer[]; // od najlacnejšej
}

export function productLd(p: LdProduct): Json {
  const offerOf = (o: LdOffer): Json => ({
    '@type': 'Offer',
    price: o.price.toFixed(2),
    priceCurrency: 'EUR',
    availability: 'https://schema.org/InStock',
    url: o.url,
    seller: { '@type': 'Organization', name: o.shop },
  });
  const prices = p.offers.map((o) => o.price);
  const gtin = p.ean && /^\d{8,14}$/.test(p.ean) ? p.ean : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    url: absoluteUrl(p.path),
    ...(p.images.length ? { image: p.images.slice(0, 5).map((i) => (i.startsWith('/') ? absoluteUrl(i) : i)) } : {}),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    ...(gtin ? { gtin } : {}),
    ...(p.mpn ? { mpn: p.mpn } : {}),
    ...(p.description ? { description: p.description.slice(0, 5000) } : {}),
    offers:
      p.offers.length > 1
        ? {
            '@type': 'AggregateOffer',
            priceCurrency: 'EUR',
            lowPrice: Math.min(...prices).toFixed(2),
            highPrice: Math.max(...prices).toFixed(2),
            offerCount: p.offers.length,
            offers: p.offers.map(offerOf),
          }
        : offerOf(p.offers[0]),
  };
}
