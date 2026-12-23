// Sitemap: /sitemap-index.xml + /sitemap-0.xml, /sitemap-1.xml… – len v produkčnom builde (UAT sa neindexuje).
import type { APIRoute, GetStaticPaths } from 'astro';
import { isUat } from '../lib/env';
import { absoluteUrl } from '../lib/seo';
import { indexXml, sitemapEntries, SITEMAP_CHUNK, urlsetXml, type SitemapEntry } from '../lib/sitemap';

export const getStaticPaths = (() => {
  if (isUat) return [];
  const all = sitemapEntries();
  const chunks: SitemapEntry[][] = [];
  for (let i = 0; i < all.length; i += SITEMAP_CHUNK) chunks.push(all.slice(i, i + SITEMAP_CHUNK));
  const newest = (list: SitemapEntry[]) => list.reduce((m, e) => (e.lastmod > m ? e.lastmod : m), new Date(0));
  return [
    {
      params: { sitemap: 'sitemap-index' },
      props: { xml: indexXml(chunks.map((c, i) => ({ url: absoluteUrl(`/sitemap-${i}.xml`), lastmod: newest(c) }))) },
    },
    ...chunks.map((c, i) => ({ params: { sitemap: `sitemap-${i}` }, props: { xml: urlsetXml(c) } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response((props as { xml: string }).xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
