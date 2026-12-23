/** Z „info [zavináč] doména“ urobí klikateľný odkaz mailto:. */
export function initEmails(): void {
  for (const el of document.querySelectorAll<HTMLElement>('.email[data-u][data-d]')) {
    const address = `${el.dataset.u}@${el.dataset.d}`;
    const a = document.createElement('a');
    a.href = `mailto:${address}`;
    a.textContent = address;
    el.replaceChildren(a);
  }
}
