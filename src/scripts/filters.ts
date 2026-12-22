// Port JavaScriptu zo sablona.html (filter, značky, porovnávač) bez zmeny správania.
// Zmeny oproti originálu: značky sú zoradené abecedne („Iné“ na konci) a tabuľka
// porovnania sa skladá cez DOM (texty z feedov sa nevkladajú ako HTML).
import { sortBrands, type BrandCount } from '../lib/brands-sort';

const MAX_COMPARE = 3;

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
  const brandFilter = $('brandFilter') as HTMLSelectElement;
  const resultsCount = $('resultsCount');
  const emptyState = $('emptyState');
  const compareBar = $('compareBar');
  const compareBarText = $('compareBarText');
  const compareModal = $('compareModal');
  const compareTableWrap = $('compareTableWrap');
  const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');

  let activeCategory = 'all';
  // Všetky možnosti podkategórií (pre všetky záložky); vo výbere sú len tie z aktívnej záložky.
  const allSubOptions = Array.from(subTypeFilter.options).map((o) => o.cloneNode(true) as HTMLOptionElement);

  function rebuildSubcategories(): void {
    subTypeFilter.textContent = '';
    for (const o of allSubOptions) if (o.dataset.tab === activeCategory) subTypeFilter.append(o.cloneNode(true));
    subTypeFilter.value = 'all';
    subTypeFilter.style.display = activeCategory !== 'all' && subTypeFilter.options.length > 1 ? 'inline-block' : 'none';
  }
  let selectedCards: HTMLElement[] = [];
  const searchIndex = new Map(cards.map((c) => [c, norm(c.dataset.name ?? '')]));

  function rebuildBrands(): void {
    const prev = brandFilter.value;
    const counts = new Map<string, BrandCount>();
    for (const c of cards) {
      if (activeCategory !== 'all' && c.dataset.category !== activeCategory) continue;
      if (activeCategory !== 'all' && subTypeFilter.value !== 'all' && c.dataset.subtype !== subTypeFilter.value) continue;
      const key = c.dataset.brand ?? 'ine';
      const entry = counts.get(key) ?? { key, name: c.dataset.brandname ?? key, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
    const brands = sortBrands([...counts.values()]);
    brandFilter.textContent = '';
    brandFilter.append(new Option('Všetky značky', 'all'));
    for (const b of brands) brandFilter.append(new Option(`${b.name} (${b.count})`, b.key));
    brandFilter.value = counts.has(prev) ? prev : 'all';
  }

  function updateCompareBar(): void {
    compareBarText.textContent = `Vybrané: ${selectedCards.length} / ${MAX_COMPARE}`;
    compareBar.classList.toggle('visible', selectedCards.length > 0);
  }

  for (const card of cards) {
    const newPrice = parseFloat(card.dataset.price ?? '0');
    const oldPriceEl = card.querySelector('.price-old');
    const oldPrice = oldPriceEl ? parseFloat(oldPriceEl.textContent ?? '') : newPrice;

    if (oldPrice > newPrice) {
      const saveDiv = document.createElement('div');
      saveDiv.className = 'save-tag';
      saveDiv.textContent = `✓ Ušetríte ${(oldPrice - newPrice).toFixed(2).replace('.', ',')} €`;
      card.querySelector('.price-box')?.after(saveDiv);
    }

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    cmpBtn.className = 'compare-check';
    cmpBtn.textContent = '+ Porovnať';
    cmpBtn.onclick = () => {
      if (selectedCards.includes(card)) {
        selectedCards = selectedCards.filter((c) => c !== card);
        cmpBtn.classList.remove('selected');
        cmpBtn.textContent = '+ Porovnať';
      } else {
        if (selectedCards.length >= MAX_COMPARE) {
          alert('Max. 3 produkty.');
          return;
        }
        selectedCards.push(card);
        cmpBtn.classList.add('selected');
        cmpBtn.textContent = '✓ V porovnaní';
      }
      updateCompareBar();
    };
    card.querySelector('.card-img-wrap')?.appendChild(cmpBtn);
  }

  $('clearCompareBtn').onclick = () => {
    selectedCards = [];
    document.querySelectorAll('.compare-check').forEach((b) => {
      b.classList.remove('selected');
      b.textContent = '+ Porovnať';
    });
    compareBar.classList.remove('visible');
  };

  $('openCompareBtn').onclick = () => {
    if (selectedCards.length < 2) {
      alert('Vyberte aspoň 2 produkty.');
      return;
    }
    const table = document.createElement('table');
    table.className = 'compare-table';
    const addRow = (label: string, fill: (td: HTMLTableCellElement, card: HTMLElement) => void) => {
      const tr = table.insertRow();
      const th = document.createElement('th');
      th.textContent = label;
      tr.append(th);
      for (const card of selectedCards) fill(tr.insertCell(), card);
    };
    const text = (card: HTMLElement, sel: string) => card.querySelector(sel)?.textContent ?? '–';

    addRow('Produkt', (td, c) => {
      const strong = document.createElement('strong');
      strong.textContent = text(c, '.product-title');
      td.append(strong);
    });
    addRow('Akciová cena', (td, c) => {
      td.style.cssText = 'color:#92400e;font-weight:800;';
      td.textContent = text(c, '.price-new');
    });
    addRow('Pôvodná cena', (td, c) => {
      td.style.cssText = 'text-decoration:line-through;color:#78716c;';
      td.textContent = text(c, '.price-old');
    });
    addRow('Zľava', (td, c) => {
      const strong = document.createElement('strong');
      strong.textContent = text(c, '.badge');
      td.append(strong);
    });
    addRow('Odkaz', (td, c) => {
      const a = document.createElement('a');
      const src = c.querySelector<HTMLAnchorElement>('.btn');
      a.href = src?.href ?? '#';
      Object.assign(a.dataset, src?.dataset ?? {});
      a.target = '_blank';
      a.rel = 'nofollow sponsored';
      a.className = 'btn';
      a.textContent = 'Do obchodu →';
      td.append(a);
    });

    compareTableWrap.replaceChildren(table);
    compareModal.classList.add('open');
  };

  $('closeModalBtn').onclick = () => compareModal.classList.remove('open');

  function updateView(): void {
    const q = norm(searchInput.value);
    const brand = brandFilter.value;
    const maxP = parseFloat(priceFilter.value);
    const sort = sortSelect.value;
    const subType = subTypeFilter.value;

    const vis = cards.filter((c) => {
      const matchCat = activeCategory === 'all' || c.dataset.category === activeCategory;
      const matchSub = activeCategory === 'all' || subType === 'all' || c.dataset.subtype === subType;
      const matchSearch = (searchIndex.get(c) ?? '').includes(q);
      const matchBrand = brand === 'all' || c.dataset.brand === brand;
      const matchPrice = parseFloat(c.dataset.price ?? '0') <= maxP;
      return matchCat && matchSub && matchSearch && matchPrice && matchBrand;
    });

    const num = (c: HTMLElement, key: 'price' | 'discount') => parseFloat(c.dataset[key] ?? '0');
    vis.sort((a, b) => {
      if (sort === 'price-asc') return num(a, 'price') - num(b, 'price');
      if (sort === 'price-desc') return num(b, 'price') - num(a, 'price');
      return num(b, 'discount') - num(a, 'discount');
    });

    for (const c of cards) c.style.display = 'none';
    for (const c of vis) {
      c.style.display = 'flex';
      grid.appendChild(c);
    }
    resultsCount.textContent = `Zobrazených akcií: ${vis.length}`;
    emptyState.style.display = vis.length === 0 ? 'block' : 'none';
  }

  tabButtons.forEach((btn) => {
    btn.onclick = () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat ?? 'all';
      rebuildSubcategories();
      rebuildBrands();
      updateView();
    };
  });

  subTypeFilter.onchange = () => {
    rebuildBrands();
    updateView();
  };
  brandFilter.onchange = updateView;
  searchInput.oninput = updateView;
  priceFilter.onchange = updateView;
  sortSelect.onchange = updateView;
  rebuildSubcategories();
  rebuildBrands();
  updateView();
}
