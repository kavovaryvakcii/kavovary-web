// Lepkavá hlavička: pri posúvaní ostane hore len posledný riadok ovládania (záložky a hľadanie).
// Hlavička je position: sticky so záporným top = -(výška hlavičky - výška pruhu). Bez skriptu nie je lepkavá.
export function initStickyHeader(): void {
  const header = document.querySelector<HTMLElement>('header.site-header.has-controls');
  const bar = header?.querySelector<HTMLElement>('.controls-bar');
  if (!header || !bar) return;
  const update = () => {
    const top = header.getBoundingClientRect().height - bar.getBoundingClientRect().height - 6;
    header.style.setProperty('--sticky-top', `${-Math.max(0, Math.round(top))}px`);
    header.classList.add('is-sticky');
  };
  update();
  new ResizeObserver(update).observe(header);
}
