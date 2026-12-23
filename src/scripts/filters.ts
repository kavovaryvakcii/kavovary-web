// Filter výpisu: záložky, podkategória, značky (viac naraz, s počtami), cena, zoradenie, hľadanie.
// Stav filtra je v adrese stránky (src/lib/filter-state.ts) – odkaz sa dá zdieľať a „Späť“ ho obnoví.
// Porovnávač je v src/scripts/compare.ts.
import { sortBrands, OTHER_BRAND_KEY, type BrandCount } from '../lib/brands-sort';
import { parseFilterState, serializeFilterState, type FilterState, type SortKey } from '../lib/filter-state';

/** Pri viac značkách sa v paneli ukáže pole na hľadanie značky. */
const BRAND_SEARCH_FROM = 10;

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Chýba prvok #${id}`);
  return el;
}

const norm = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

export function initFilters(): void {
  const grid = $('productsGrid');
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('.card'));
  const searchInput = $('searchInput') as HTMLInputElement;
  const priceFilter = $('priceFilter') as HTMLSelectElement;
  const sortSelect = $('sortSelect') as HTMLSelectElement;
  const subTypeFilter = $('subTypeFilter') as HTMLSelectElement;
  const brandToggle = $('brandToggle') as HTMLButtonElement;
  const brandPanel = $('brandPanel');
  const brandSearch = $('brandSearch') as HTMLInputElement;
  const brandList = $('brandList');
  const resultsCount = $('resultsCount');
  const emptyState = $('emptyState');
  const brandPageLink = document.getElementById('brandPageLink');
  const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn'));

  // Všetky možnosti podkategórií (pre všetky záložky); vo výbere sú len tie z aktívnej záložky.
  const allSubOptions = Array.from(subTypeFilter.options).map((o) => o.cloneNode(true) as HTMLOptionElement);
  const searchIndex = new Map(cards.map((c) => [c, norm(c.dataset.name ?? '')]));
  const brandNames = new Map(cards.map((c) => [c.dataset.brand ?? OTHER_BRAND_KEY, c.dataset.brandname ?? '']));

  const gridAds = Array.from(grid.querySelectorAll<HTMLElement>('.ad-in-grid'));
  const adEvery = Number(grid.dataset.adEvery ?? 0);

  let activeCategory = 'all';
  let selectedBrands = new Set<string>();

  // ---- podkategórie ----
  function rebuildSubcategories(): void {
    subTypeFilter.textContent = '';
    for (const o of allSubOptions) if (o.dataset.tab === activeCategory) subTypeFilter.append(o.cloneNode(true));
    subTypeFilter.value = 'all';
    subTypeFilter.style.display = activeCategory !== 'all' && subTypeFilter.options.length > 1 ? 'inline-block' : 'none';
  }

  // ---- podmienky filtra ----
  const matchesExceptBrand = (c: HTMLElement): boolean => {
    const subType = subTypeFilter.value || 'all';
    const q = norm(searchInput.value);
    const maxP = parseFloat(priceFilter.value);
    return (
      (activeCategory === 'all' || c.dataset.category === activeCategory) &&
      (activeCategory === 'all' || subType === 'all' || c.dataset.subtype === subType) &&
      (searchIndex.get(c) ?? '').includes(q) &&
      parseFloat(c.dataset.price ?? '0') <= maxP
    );
  };
  const matchesBrand = (c: HTMLElement) => selectedBrands.size === 0 || selectedBrands.has(c.dataset.brand ?? OTHER_BRAND_KEY);

  // ---- značky ----
  function rebuildBrands(): void {
    const counts = new Map<string, BrandCount>();
    for (const c of cards) {
      if (!matchesExceptBrand(c)) continue;
      const key = c.dataset.brand ?? OTHER_BRAND_KEY;
      const entry = counts.get(key) ?? { key, name: c.dataset.brandname ?? key, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
    // Vybrané značky ostanú v zozname aj s 0 produktmi, aby sa dali odškrtnúť.
    for (const key of selectedBrands) {
      if (!counts.has(key)) counts.set(key, { key, name: brandNames.get(key) || key, count: 0 });
    }
    const brands = sortBrands([...counts.values()]);
    brandList.textContent = '';
    for (const b of brands) {
      const label = document.createElement('label');
      label.className = 'brand-option';
      label.dataset.search = norm(b.name);
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = b.key;
      box.checked = selectedBrands.has(b.key);
      box.onchange = () => {
        if (box.checked) selectedBrands.add(b.key);
        else selectedBrands.delete(b.key);
        update(false);
      };
      const name = document.createElement('span');
      name.textContent = b.name;
      const count = document.createElement('span');
      count.className = 'brand-count';
      count.textContent = String(b.count);
      label.append(box, name, count);
      brandList.append(label);
    }
    brandSearch.hidden = brands.length <= BRAND_SEARCH_FROM;
    filterBrandList();
    updateBrandToggle();
  }

  function filterBrandList(): void {
    const q = norm(brandSearch.value);
    for (const el of brandList.querySelectorAll<HTMLElement>('.brand-option')) {
      el.hidden = q !== '' && !(el.dataset.search ?? '').includes(q);
    }
  }

  function updateBrandToggle(): void {
    const n = selectedBrands.size;
    const single = n === 1 ? [...selectedBrands][0] : null;
    brandToggle.textContent = n === 0 ? 'Všetky značky ▾' : single ? `${brandNames.get(single) || single} ▾` : `Značky (${n}) ▾`;
    brandToggle.classList.toggle('active', n > 0);
    // Odkaz na stránku značky, keď je vybraná práve jedna (a nie sme práve na nej).
    if (brandPageLink) {
      const href = single && single !== OTHER_BRAND_KEY ? `/znacky/${single}/` : null;
      brandPageLink.hidden = !href || location.pathname === href;
      if (href) {
        const a = brandPageLink.querySelector('a')!;
        a.href = href;
        a.textContent = `Všetky akcie ${brandNames.get(single!) || single} →`;
      }
    }
  }

  function openPanel(open: boolean): void {
    brandPanel.hidden = !open;
    brandToggle.setAttribute('aria-expanded', String(open));
    if (open) (brandSearch.hidden ? brandList.querySelector('input') : brandSearch)?.focus();
  }

  brandToggle.onclick = () => openPanel(brandPanel.hasAttribute('hidden'));
  $('brandDone').onclick = () => {
    openPanel(false);
    brandToggle.focus();
  };
  $('brandClear').onclick = () => {
    selectedBrands.clear();
    update(true);
  };
  brandSearch.oninput = filterBrandList;
  document.addEventListener('click', (e) => {
    const t = e.target as Node;
    if (!brandPanel.hasAttribute('hidden') && !brandPanel.contains(t) && !brandToggle.contains(t)) openPanel(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !brandPanel.hasAttribute('hidden')) {
      openPanel(false);
      brandToggle.focus();
    }
  });

  // ---- stav v adrese ----
  function currentState(): FilterState {
    const price = parseFloat(priceFilter.value);
    return {
      category: activeCategory,
      sub: subTypeFilter.value || 'all',
      brands: [...selectedBrands],
      price: price >= 99999 ? null : price,
      sort: sortSelect.value as SortKey,
      q: searchInput.value,
    };
  }

  function writeUrl(): void {
    const url = location.pathname + serializeFilterState(currentState()) + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
  }

  function applyState(s: FilterState): void {
    const tab = tabButtons.find((b) => b.dataset.cat === s.category);
    activeCategory = tab ? s.category : 'all';
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.cat === activeCategory));
    rebuildSubcategories();
    if ([...subTypeFilter.options].some((o) => o.value === s.sub)) subTypeFilter.value = s.sub;
    const known = new Set(cards.map((c) => c.dataset.brand ?? OTHER_BRAND_KEY));
    selectedBrands = new Set(s.brands.filter((b) => known.has(b)));
    priceFilter.value = s.price === null ? '99999' : String(s.price);
    if (priceFilter.selectedIndex < 0) priceFilter.value = '99999';
    sortSelect.value = s.sort;
    searchInput.value = s.q;
  }

  // ---- výpis ----
  function updateView(): void {
    const sort = sortSelect.value;
    const vis = cards.filter((c) => matchesExceptBrand(c) && matchesBrand(c));
    const num = (c: HTMLElement, key: 'price' | 'discount') => parseFloat(c.dataset[key] ?? '0');
    vis.sort((a, b) => {
      if (sort === 'price-asc') return num(a, 'price') - num(b, 'price');
      if (sort === 'price-desc') return num(b, 'price') - num(a, 'price');
      // Sponzorované sú na začiatku len pri predvolenom zoradení.
      return Number('sponsored' in b.dataset) - Number('sponsored' in a.dataset) || num(b, 'discount') - num(a, 'discount');
    });
    for (const c of cards) c.style.display = 'none';
    for (const c of vis) {
      c.style.display = 'flex';
      grid.appendChild(c);
    }
    // Reklamy vo výpise: po každom N-tom zobrazenom produkte, nadbytočné sa skryjú.
    gridAds.forEach((ad, i) => {
      const after = vis[(i + 1) * adEvery - 1];
      ad.hidden = !after;
      after?.after(ad);
    });
    resultsCount.textContent = `Zobrazených akcií: ${vis.length}`;
    emptyState.style.display = vis.length === 0 ? 'block' : 'none';
  }

  /**
   * Prepočíta výpis a adresu. Počty pri značkách závisia len od ostatných filtrov,
   * preto sa po kliknutí na značku zoznam neprestavuje (fokus ostane na zaškrtávacom políčku).
   */
  function update(brands = true): void {
    if (brands) rebuildBrands();
    else updateBrandToggle();
    updateView();
    writeUrl();
  }

  tabButtons.forEach((btn) => {
    btn.onclick = () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat ?? 'all';
      rebuildSubcategories();
      update();
    };
  });
  subTypeFilter.onchange = () => update();
  searchInput.oninput = () => update();
  priceFilter.onchange = () => update();
  sortSelect.onchange = () => update();

  applyState(parseFilterState(location.search));
  update();
  // Pri návrate „Späť“ z vyrovnávacej pamäte prehliadača sa obnoví stav z adresy.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      applyState(parseFilterState(location.search));
      update();
    }
  });
}
