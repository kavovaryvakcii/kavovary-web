// Testovacie dáta pre lokálny vývoj a kontrolu PR (bez sťahovania feedov):
// zo živého výstupu `npm run feeds` uloží src/data/products.json (bez popisov a parametrov)
// a tests/fixtures/products.sample.json (po 5 produktov z každej záložky).
// Použitie: npm run feeds && npm run fixture
import { readFileSync, writeFileSync } from 'node:fs';

const live = JSON.parse(readFileSync('src/data/products.live.json', 'utf8'));
const slim = live.map(({ description, params, ...p }) => p);
writeFileSync('src/data/products.json', JSON.stringify(slim, null, 1) + '\n');
const sample = ['kavovary', 'kava', 'rucna', 'prislusenstvo'].flatMap((c) => slim.filter((p) => p.category === c).slice(0, 5));
writeFileSync('tests/fixtures/products.sample.json', JSON.stringify(sample, null, 1) + '\n');
console.log(`src/data/products.json: ${slim.length} produktov, vzorka: ${sample.length}`);
