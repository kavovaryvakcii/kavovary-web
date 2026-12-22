import { describe, expect, it } from 'vitest';
import { CATEGORY_MAP, GOOGLE_MAP } from '../../config/category-map.ts';
import { OVERRIDES } from '../../config/overrides.ts';
import { SUBCATEGORIES, TABS, getSub } from '../../config/taxonomy.ts';
import { categorize } from '../../feeds/categorize.ts';
import { sortOptions } from '../../src/lib/sort-options.ts';
import feedCategories from '../fixtures/feed-categories.json';

describe('taxonómia', () => {
  it('kľúče podkategórií sú jedinečné a každá záložka má svoju „Ostatné“', () => {
    expect(new Set(SUBCATEGORIES.map((n) => n.key)).size).toBe(SUBCATEGORIES.length);
    for (const t of TABS) expect(getSub(t.otherKey)?.tab).toBe(t.key);
  });
  it('slugy sú bez diakritiky a jedinečné v rámci záložky', () => {
    for (const t of TABS) {
      const slugs = SUBCATEGORIES.filter((n) => n.tab === t.key).map((n) => n.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const sl of slugs) expect(sl).toMatch(/^[a-z0-9-]+$/);
    }
  });
  it('mapovanie, Google mapovanie aj výnimky odkazujú na existujúce podkategórie', () => {
    const subs = [...Object.values(CATEGORY_MAP).flat(), ...GOOGLE_MAP].map(([, sub]) => sub);
    subs.push(...OVERRIDES.flatMap((o) => (o.sub ? [o.sub] : [])));
    for (const sub of subs) expect(getSub(sub), sub).toBeDefined();
  });
  // Zoznam zo živých feedov 22. 12. 2026 (bez kategórií zobrazených len cez výnimku z config/overrides.ts)
  it('každá kategória, ktorá sa dnes zobrazuje, sa zaradí', () => {
    for (const [shop, path] of feedCategories as [string, string][]) {
      expect(categorize({ shop, path, name: 'X' }), `${shop}: ${path}`).not.toBeNull();
    }
  });
  it('výber podkategórií: abecedne, Ostatné na konci', () => {
    const t = TABS.find((x) => x.key === 'prislusenstvo')!;
    const labels = sortOptions(SUBCATEGORIES.filter((n) => n.tab === t.key), (n) => n.label, (n) => n.key === t.otherKey).map((n) => n.label);
    expect(labels).toEqual([
      'Baristické pomôcky', 'Čistenie a odvápnenie', 'Mlynčeky', 'Napeňovače a kanvičky na mlieko',
      'Skladovanie kávy', 'Šálky a hrnčeky', 'Ostatné príslušenstvo',
    ]);
    const kavovary = sortOptions(SUBCATEGORIES.filter((n) => n.tab === 'kavovary'), (n) => n.label, (n) => n.key === 'ine').map((n) => n.label);
    expect(kavovary).toEqual(['Automatické kávovary', 'Kapsulové kávovary', 'Pákové kávovary', 'Prekvapkávacie kávovary', 'Ostatné kávovary']);
  });
});
