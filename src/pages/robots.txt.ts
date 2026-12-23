// robots.txt podľa prostredia: UAT sa vyhľadávačom úplne zakáže, produkcia odkazuje na sitemap.
import type { APIRoute } from 'astro';
import { isUat } from '../lib/env';
import { PROD_URL } from '../../config/site';

export const GET: APIRoute = () => {
  const body = isUat
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /reports/\nDisallow: /data/\n\nSitemap: ${PROD_URL}/sitemap-index.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
