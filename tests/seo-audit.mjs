// Kontrola SEO nad zostaveným webom: node tests/seo-audit.mjs [dist]
// Produkčný build (DEPLOY_ENV=production): každá stránka bez noindex musí byť v sitemap a naopak;
// canonical na ostrú doménu bez parametrov, titulky ≤ 60 a popisy ≤ 160 znakov, čitateľné JSON-LD.
import fs from 'node:fs';
import path from 'node:path';
const dist = process.argv[2] ?? 'dist';
const prod = 'https://kavovaryvakcii.sk';
const html = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) html.push(p); } })(dist);
const sm = fs.existsSync(path.join(dist, 'sitemap-0.xml')) ? new Set([...fs.readFileSync(path.join(dist, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) : null;
const problems = [];
let indexed = 0, ldBlocks = 0, longT = 0, longD = 0;
for (const f of html) {
  const h = fs.readFileSync(f, 'utf8');
  const rel = '/' + path.relative(dist, f).replace(/index\.html$/, '').replace(/\\/g, '/');
  const isRedirect = /http-equiv="refresh"/.test(h);
  if (isRedirect) continue;
  const robots = h.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? null;
  const title = h.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const t = title.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const d = desc.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  if ([...t].length > 60) { longT++; if (longT < 4) problems.push(`titulok ${[...t].length}: ${rel} ${t}`); }
  if ([...d].length > 160) { longD++; if (longD < 4) problems.push(`popis ${[...d].length}: ${rel}`); }
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    ldBlocks++;
    try { JSON.parse(m[1]); } catch (e) { problems.push(`JSON-LD nečitateľný: ${rel}`); }
  }
  const canonical = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!rel.startsWith('/404') && (!canonical || !canonical.startsWith(prod + '/') || canonical.includes('?'))) problems.push(`canonical: ${rel} ${canonical}`);
  const isIndexed = robots === null;
  if (isIndexed) indexed++;
  if (sm) {
    const url = prod + rel;
    if (isIndexed && !sm.has(url) && rel !== '/404.html') problems.push(`indexovaná, ale nie je v sitemap: ${rel}`);
    if (!isIndexed && sm.has(url)) problems.push(`v sitemap, ale noindex: ${rel}`);
  }
}
console.log(JSON.stringify({ html: html.length, indexed, sitemap: sm?.size ?? null, ldBlocks, longTitles: longT, longDesc: longD }));
console.log(problems.slice(0, 20).join('\n') || 'bez problémov');
process.exit(problems.length ? 1 : 0);
