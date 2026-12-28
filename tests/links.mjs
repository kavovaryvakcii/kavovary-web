// Kontrola odkazov do obchodov nad zostaveným webom, beží na konci každého `npm run build`:
// node tests/links.mjs [dist]
// MONETIZATION 'off': nikde v dist/ nie je adresa affiliate siete a „Do obchodu“ smeruje na doménu obchodu, rel bez „sponsored“.
// MONETIZATION 'on': „Do obchodu“ ide cez go.dognet.com/?chid= a rel má „sponsored“.
// Režim sa číta zo zostaveného webu (data-shop-rel na <body>).
import fs from 'node:fs';
import path from 'node:path';

const dist = process.argv[2] ?? 'dist';
const NETWORKS = /(?:go\.dognet\.(?:com|sk)|tradedoubler\.com|ehub\.cz|anrdoezrs\.net|dpbolvw\.net|jdoqocy\.com|kqzyfj\.com|tkqlhce\.com|admitad\.com|awin1\.com)/i;
const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
const unescape = (s) => s.replace(/&#38;|&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;|&#34;/g, '"');
const on = /<body[^>]*data-shop-rel="[^"]*sponsored/.test(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'));

const problems = [];
let links = 0;
for (const f of files) {
  if (!/\.(html|js|json|xml|txt|css)$/.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  const rel = path.relative(dist, f);
  // reports/ sú výpisy pre majiteľa, môžu obsahovať vzorky z feedov v teste
  if (!on && !rel.startsWith('reports') && NETWORKS.test(text)) problems.push(`${rel}: ${text.match(NETWORKS)[0]}`);
  if (!f.endsWith('.html')) continue;
  for (const [tag] of text.matchAll(/<a\s[^>]*data-pid=[^>]*>/g)) {
    links++;
    const attr = (n) => unescape(tag.match(new RegExp(`\\s${n}="([^"]*)"`))?.[1] ?? '');
    const href = attr('href');
    const shop = attr('data-shop').toLowerCase();
    let host = '';
    try { host = new URL(href).hostname; } catch { /* neplatná adresa = problém nižšie */ }
    const ok = on
      ? href.startsWith('https://go.dognet.com/?chid=') && attr('rel').includes('sponsored')
      : !!shop && (host === shop || host.endsWith(`.${shop}`)) && attr('rel') === 'nofollow';
    if (!ok) problems.push(`${rel}: ${shop} → ${href} (rel ${attr('rel')})`);
  }
}
if (!links) problems.push('v zostavenom webe nie je ani jeden odkaz do obchodu');
console.log(`Odkazy do obchodov: ${links}, provízie ${on ? 'zapnuté' : 'vypnuté'}, problémov ${problems.length}`);
if (problems.length) console.log(problems.slice(0, 20).join('\n'));
process.exit(problems.length ? 1 : 0);
