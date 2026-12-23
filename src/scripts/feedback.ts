// Spätná väzba k webu: okno z pätičky a odoslanie do Google Tabuľky. V prehliadači sa nič neukladá.
/** Skript v tabuľke odmieta formulár vyplnený rýchlejšie (robot) – rýchly človek chvíľu počká. */
const MIN_FILL_MS = 3000;

export function initFeedback(): void {
  const form = document.querySelector<HTMLFormElement>('form.feedback-form');
  if (!form) return;
  const dialog = document.querySelector<HTMLDialogElement>('#feedbackDialog');
  const done = document.querySelector<HTMLElement>('.feedback-done')!;
  const status = form.querySelector<HTMLElement>('.feedback-status')!;
  const text = form.querySelector<HTMLTextAreaElement>('textarea')!;
  const email = form.querySelector<HTMLInputElement>('input[type=email]')!;
  const counter = form.querySelector<HTMLElement>('[data-counter]')!;
  let shownAt = performance.now();

  if (dialog) {
    document.querySelector('[data-feedback-open]')?.addEventListener('click', (e) => {
      const m = e as MouseEvent;
      if (m.ctrlKey || m.metaKey || m.shiftKey) return; // nová karta: otvorí sa /spatna-vazba/
      e.preventDefault();
      shownAt = performance.now();
      dialog.showModal();
    });
    dialog.querySelector('[data-feedback-close]')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      // Klik na okraj okna má cieľ dialog tiež; zavrie sa len kliknutím mimo neho.
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }

  text.addEventListener('input', () => (counter.textContent = String(text.value.length)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const stars = Number(new FormData(form).get('stars'));
    if (!(stars >= 1 && stars <= 5)) {
      status.textContent = 'Vyberte počet hviezdičiek.';
      return;
    }
    if (!email.checkValidity()) {
      status.textContent = 'Skontrolujte e-mailovú adresu alebo ju nechajte prázdnu.';
      email.focus();
      return;
    }
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    button.disabled = true;
    status.textContent = 'Odosielam…';
    const wait = MIN_FILL_MS + 100 - (performance.now() - shownAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      // Google Apps Script neposiela hlavičky CORS – odpoveď sa nedá prečítať, odoslanie áno.
      await fetch(form.dataset.endpoint!, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          type: 'feedback',
          stars,
          text: text.value.trim(),
          email: email.value.trim(),
          website: (form.elements.namedItem('website') as HTMLInputElement).value,
          page: location.hostname + location.pathname,
          width: window.innerWidth,
          ms: Math.round(performance.now() - shownAt),
        }),
      });
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      button.disabled = false;
      status.textContent = 'Nepodarilo sa odoslať, skúste neskôr.';
    }
  });
}
