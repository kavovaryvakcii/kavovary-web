// Prechod do obchodu: pri kliknutí na odkaz s data-pid pošle záznam do Google Tabuľky (navigator.sendBeacon).
// Neukladá nič do prehliadača (žiadne cookies ani localStorage) – v rámci jednej stránky sa produkt počíta raz.
export function initTracking(): void {
  const endpoint = document.body.dataset.statsUrl;
  if (!endpoint || !('sendBeacon' in navigator)) return;
  const sent = new Set<string>();
  const onClick = (e: MouseEvent) => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-pid]');
    const d = a?.dataset;
    if (!d?.pid || sent.has(d.pid)) return;
    sent.add(d.pid);
    const body = JSON.stringify({
      type: 'click',
      id: d.pid,
      shop: d.shop,
      name: d.pname,
      price: Number(d.price),
      discount: Number(d.discount),
      category: d.pcat,
      // s doménou – skúšobné kliky z UAT sa v tabuľke dajú odlíšiť od ostrej prevádzky
      page: location.hostname + location.pathname,
    });
    navigator.sendBeacon(endpoint, new Blob([body], { type: 'text/plain' }));
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
}
