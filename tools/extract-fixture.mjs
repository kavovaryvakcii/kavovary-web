// Jednorazový prevod dnešného webu (index.html z vetvy gh-pages) na testovacie dáta.
// Použitie: git show origin/gh-pages:index.html > /tmp/index.html
//           node tools/extract-fixture.mjs /tmp/index.html
// Vo fáze 3 tieto dáta nahradí výstup `npm run feeds`.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const src = process.argv[2];
if (!src) {
  console.error('Chýba cesta k index.html');
  process.exit(1);
}
const html = readFileSync(src, 'utf8');

const unescape = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m ? unescape(m[1]) : '';
};

const cards = html.split('<article class="card"').slice(1);
const products = cards.map((chunk) => {
  const open = chunk.slice(0, chunk.indexOf('>'));
  const shopLine = unescape(chunk.match(/<div class="shop-name">([^<]*)<\/div>/)?.[1] ?? '');
  const [shop, subtypeName] = shopLine.split(' • ');
  const name = unescape(chunk.match(/<h2 class="product-title">([^<]*)<\/h2>/)?.[1] ?? '');
  const img = chunk.match(/<img src="([^"]*)"/)?.[1];
  const link = chunk.match(/<a href="([^"]*)"/)?.[1] ?? '';
  const price = Number(attr(open, 'data-price'));
  const oldMatch = chunk.match(/<span class="price-old">([\d.]+) €<\/span>/);
  return {
    id: createHash('sha1').update(`${shop}|${name}|${link}`).digest('hex').slice(0, 12),
    shop,
    name,
    affUrl: unescape(link),
    images: img ? [unescape(img)] : [],
    brandKey: attr(open, 'data-brand'),
    brandName: attr(open, 'data-brandname'),
    category: attr(open, 'data-category'),
    subcategory: attr(open, 'data-subtype'),
    subcategoryName: subtypeName ?? '',
    price,
    oldPrice: oldMatch ? Number(oldMatch[1]) : price,
    discount: Number(attr(open, 'data-discount')),
    currency: 'EUR',
  };
});

const bad = products.filter((p) => !p.name || !p.shop || !p.affUrl || !(p.price > 0));
if (bad.length) {
  console.error(`Neúplné záznamy: ${bad.length}`);
  process.exit(1);
}

writeFileSync('src/data/products.json', JSON.stringify(products, null, 1) + '\n');
// Malá vzorka pre testy: z každej kategórie niekoľko produktov.
const sample = ['kavovary', 'kava', 'rucna', 'prislusenstvo'].flatMap((c) =>
  products.filter((p) => p.category === c).slice(0, 5),
);
writeFileSync('tests/fixtures/products.sample.json', JSON.stringify(sample, null, 1) + '\n');
console.log(`Produktov: ${products.length}, vzorka: ${sample.length}`);
