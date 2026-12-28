// Porovnávač: najviac 3 produkty, výber v sessionStorage (prežije prechod medzi podstránkami).
// Tlačidlo „+ Porovnať“ dostane každá karta (.card) a tlačidlo na detaile (#detailCompare s data-cmp).
import { COMPARE_KEY, MAX_COMPARE, addItem, parseStored, removeItem, type CompareItem } from '../lib/compare-store';

function load(): CompareItem[] {
  try {
    return parseStored(sessionStorage.getItem(COMPARE_KEY));
  } catch {
    return [];
  }
}
function save(list: CompareItem[]): void {
  try {
    sessionStorage.setItem(COMPARE_KEY, JSON.stringify(list));
  } catch {
    /* súkromný režim bez úložiska – výber platí len na tejto stránke */
  }
}

/** Údaje na porovnanie vytiahnuté z karty produktu. */
function itemFromCard(card: HTMLElement): CompareItem | null {
  const id = card.dataset.id;
  const shopLink = card.querySelector<HTMLAnchorElement>('.btn-shop');
  if (!id || !shopLink) return null;
  const text = (sel: string) => card.querySelector(sel)?.textContent?.trim() ?? '';
  const img = card.querySelector<HTMLImageElement>('.card-img');
  const detail = card.querySelector<HTMLAnchorElement>('.product-title a');
  return {
    id,
    name: text('.product-title'),
    shop: text('.shop-name').split('•')[0].trim(),
    price: text('.price-new'),
    old: text('.price-old'),
    badge: [text('.badge'), text('.badge-saved')].filter(Boolean).join(' · '),
    img: img?.getAttribute('src') ?? '',
    href: detail?.getAttribute('href') ?? '',
    aff: shopLink.href,
    track: { ...shopLink.dataset } as Record<string, string>,
  };
}

const LABEL_OFF = '+ Porovnať';
const LABEL_ON = '✓ V porovnaní';

export function initCompare(): void {
  const found = ['compareBar', 'compareBarText', 'compareMsg', 'compareModal', 'compareTableWrap'].map((id) => document.getElementById(id));
  if (found.some((el) => !el)) return;
  const [bar, barText, msg, modal, wrap] = found as HTMLElement[];

  let list = load();
  const buttons = new Map<string, HTMLButtonElement[]>();
  let msgTimer = 0;

  const say = (t: string) => {
    msg.textContent = t;
    clearTimeout(msgTimer);
    msgTimer = window.setTimeout(() => (msg.textContent = ''), 4000);
  };

  function render(): void {
    barText.textContent = `Vybrané: ${list.length} / ${MAX_COMPARE}`;
    bar.classList.toggle('visible', list.length > 0);
    for (const [id, btns] of buttons) {
      const on = list.some((i) => i.id === id);
      for (const b of btns) {
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', String(on));
        b.textContent = on ? LABEL_ON : LABEL_OFF;
      }
    }
  }

  function toggle(item: CompareItem): void {
    list = load(); // výber mohol zmeniť iný panel prehliadača
    if (list.some((i) => i.id === item.id)) {
      list = removeItem(list, item.id);
    } else {
      const r = addItem(list, item);
      if (r.result === 'full') {
        say(`Najviac ${MAX_COMPARE} produkty – jeden odober.`);
        return;
      }
      list = r.list;
      msg.textContent = '';
    }
    save(list);
    render();
  }

  function register(id: string, btn: HTMLButtonElement, getItem: () => CompareItem | null): void {
    btn.type = 'button';
    btn.onclick = () => {
      const item = getItem();
      if (item) toggle(item);
    };
    buttons.set(id, [...(buttons.get(id) ?? []), btn]);
  }

  for (const card of document.querySelectorAll<HTMLElement>('.card')) {
    const id = card.dataset.id;
    if (!id || !card.querySelector('.btn-shop')) continue;
    const btn = document.createElement('button');
    btn.className = 'compare-check';
    register(id, btn, () => itemFromCard(card));
    card.querySelector('.card-img-wrap')?.appendChild(btn);
  }

  const detailBtn = document.getElementById('detailCompare') as HTMLButtonElement | null;
  if (detailBtn?.dataset.cmp) {
    const item = parseStored(`[${detailBtn.dataset.cmp}]`)[0];
    if (item) register(item.id, detailBtn, () => item);
  }

  document.getElementById('clearCompareBtn')!.onclick = () => {
    list = [];
    save(list);
    msg.textContent = '';
    render();
  };

  document.getElementById('openCompareBtn')!.onclick = () => {
    list = load();
    if (list.length < 2) {
      say('Vyber aspoň 2 produkty.');
      return;
    }
    wrap.replaceChildren(buildTable(list, (id) => {
      list = removeItem(load(), id);
      save(list);
      render();
      if (list.length < 2) modal.classList.remove('open');
      else document.getElementById('openCompareBtn')!.click();
    }));
    modal.classList.add('open');
    document.getElementById('closeModalBtn')?.focus();
  };

  const close = () => modal.classList.remove('open');
  document.getElementById('closeModalBtn')!.onclick = close;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) close();
  });
  // Návrat tlačidlom Späť (stránka z vyrovnávacej pamäte) – výber sa mohol medzitým zmeniť
  window.addEventListener('pageshow', () => {
    list = load();
    render();
  });
  render();
}

function buildTable(items: CompareItem[], onRemove: (id: string) => void): HTMLTableElement {
  const table = document.createElement('table');
  table.className = 'compare-table';
  const addRow = (label: string, fill: (td: HTMLTableCellElement, i: CompareItem) => void) => {
    const tr = table.insertRow();
    const th = document.createElement('th');
    th.textContent = label;
    tr.append(th);
    for (const i of items) fill(tr.insertCell(), i);
  };
  addRow('Produkt', (td, i) => {
    const a = document.createElement(i.href ? 'a' : 'span');
    if (a instanceof HTMLAnchorElement) a.href = i.href;
    a.className = 'compare-product';
    if (i.img) {
      const img = document.createElement('img');
      img.src = i.img;
      img.alt = '';
      img.width = 72;
      img.height = 72;
      img.loading = 'lazy';
      img.onerror = () => img.remove();
      a.append(img);
    }
    const strong = document.createElement('strong');
    strong.textContent = i.name;
    a.append(strong);
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'compare-remove';
    rm.textContent = 'Odobrať';
    rm.onclick = () => onRemove(i.id);
    td.append(a, rm);
  });
  addRow('Obchod', (td, i) => (td.textContent = i.shop || '–'));
  addRow('Akciová cena', (td, i) => {
    td.className = 'compare-price';
    td.textContent = i.price || '–';
  });
  addRow('Pôvodná cena', (td, i) => {
    td.className = 'compare-old';
    td.textContent = i.old || '–';
  });
  addRow('Zľava', (td, i) => {
    const strong = document.createElement('strong');
    strong.textContent = i.badge || '–';
    td.append(strong);
  });
  addRow('Odkaz', (td, i) => {
    if (!i.aff) return;
    const a = document.createElement('a');
    a.href = i.aff;
    Object.assign(a.dataset, i.track);
    a.target = '_blank';
    a.rel = document.body.dataset.shopRel ?? 'nofollow';
    a.className = 'btn';
    a.textContent = 'Do obchodu →';
    td.append(a);
  });
  return table;
}
