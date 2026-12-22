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

/** Úspora v € pre odznak: „40 €“ (od 10 € bez centov), „5,00 €“; bez úspory null. */
export function savedText(p: { price: number; oldPrice: number }): string | null {
  const saved = p.oldPrice > p.price ? p.oldPrice - p.price : 0;
  if (saved <= 0) return null;
  return saved >= 10 ? `${Math.round(saved)} €` : `${saved.toFixed(2).replace('.', ',')} €`;
}

/** Odznak zľavy a úspory v jednom riadku: „−25 % · −40 €“ (detail, porovnávač); bez zľavy null. */
export function discountBadge(p: { price: number; oldPrice: number; discount: number }): string | null {
  if (p.discount <= 0) return null;
  const saved = savedText(p);
  return `−${p.discount} %${saved ? ` · −${saved}` : ''}`;
}
