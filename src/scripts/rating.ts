// Formulár hodnotenia na detaile produktu: odošle hviezdičky a text do Google Tabuľky.
// Po odoslaní si prehliadač zapamätá (localStorage), že produkt už hodnotil – na žiadosť návštevníka,
// aby sa to isté hodnotenie neposlalo dvakrát. Nič iné sa neukladá.
const STORE = 'kvv-hodnotene:';

export function initRatingForm(): void {
  const form = document.querySelector<HTMLFormElement>('form.rating-form');
  const done = document.querySelector<HTMLElement>('.rating-done');
  if (!form) return;
  const d = form.dataset;
  const status = form.querySelector<HTMLElement>('.rating-status')!;
  const text = form.querySelector<HTMLTextAreaElement>('textarea')!;
  const counter = form.querySelector<HTMLElement>('[data-counter]')!;

  const rated = () => {
    try {
      return localStorage.getItem(STORE + d.key) !== null;
    } catch {
      return false;
    }
  };
  const showDone = () => {
    form.hidden = true;
    if (done) done.hidden = false;
  };
  if (rated()) return showDone();

  text.addEventListener('input', () => (counter.textContent = String(text.value.length)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const stars = Number(new FormData(form).get('stars'));
    if (!(stars >= 1 && stars <= 5)) {
      status.textContent = 'Vyberte počet hviezdičiek.';
      return;
    }
    const website = (form.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    button.disabled = true;
    status.textContent = 'Odosielam…';
    try {
      // Google Apps Script neposiela hlavičky CORS – odpoveď sa nedá prečítať, odoslanie áno.
      await fetch(d.endpoint!, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          type: 'rating',
          id: d.pid,
          key: d.key,
          name: d.pname,
          stars,
          text: text.value.trim().slice(0, 500),
          website,
          page: location.hostname + location.pathname,
        }),
      });
      try {
        localStorage.setItem(STORE + d.key, String(stars));
      } catch {
        // súkromný režim – nevadí
      }
      form.reset();
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.textContent =
          'Ďakujeme za hodnotenie! Hviezdičky sa započítajú pri najbližšej aktualizácii webu (do 3 hodín), komentár zverejníme po kontrole.';
      }
    } catch {
      button.disabled = false;
      status.textContent = 'Odoslanie sa nepodarilo. Skúste to, prosím, znova.';
    }
  });
}
