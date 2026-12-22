// Lepkavá hlavička: pri posúvaní ostane hore len posledný riadok ovládania (záložky a hľadanie).
// Hlavička je position: sticky so záporným top = -(výška hlavičky - výška pruhu). Bez skriptu nie je lepkavá.
export function initStickyHeader(): void {
  const header = document.querySelector<HTMLElement>('header.site-header.has-controls');
  const bar = header?.querySelector<HTMLElement>('.controls-bar');
  if (!header || !bar) return;
  const update = () => {
    // Viditeľná ostane časť od vrchu pruhu po spodok hlavičky (+6 px vzduchu nad pruhom).
    const h = header.getBoundingClientRect();
    const visible = h.bottom - bar.getBoundingClientRect().top + 6;
    const top = h.height - visible;
    header.style.setProperty('--sticky-top', `${-Math.max(0, Math.round(top))}px`);
    header.classList.add('is-sticky');
  };
  update();
  new ResizeObserver(update).observe(header);
}
