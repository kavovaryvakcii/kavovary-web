/** Cena ako v dnešnom webe: dve desatinné miesta s bodkou a „ €“ (napr. „29.00 €“). */
export function formatPrice(value: number): string {
  return `${value.toFixed(2)} €`;
}

/** URL slug bez diakritiky: „Pákové kávovary“ → „pakove-kavovary“. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Čas vo formáte dd.mm.rrrr hh:mm v slovenskom časovom pásme. */
export function formatDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('sk-SK', {
    timeZone: 'Europe/Bratislava',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}.${get('month')}.${get('year')} ${get('hour')}:${get('minute')}`;
}

/** Odznak zľavy a úspory v jednom: „−25 % · −40 €“ (úspora od 10 € bez centov); bez zľavy null. */
export function discountBadge(p: { price: number; oldPrice: number; discount: number }): string | null {
  if (p.discount <= 0) return null;
  const saved = p.oldPrice > p.price ? p.oldPrice - p.price : 0;
  const savedText = saved >= 10 ? `${Math.round(saved)} €` : `${saved.toFixed(2).replace('.', ',')} €`;
  return `−${p.discount} %${saved > 0 ? ` · −${savedText}` : ''}`;
}
