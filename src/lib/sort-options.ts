/**
 * Pravidlo pre všetky výberové zoznamy (značky, typy, podkategórie):
 * abecedne podľa slovenskej abecedy bez ohľadu na veľké písmená,
 * položka „Ostatné/Iné“ vždy na konci. „Všetky …“ sa do zoznamu nedáva – je pevne prvá v HTML.
 */
export function sortOptions<T>(items: readonly T[], name: (item: T) => string, isLast: (item: T) => boolean): T[] {
  return [...items].sort((a, b) => {
    const la = isLast(a);
    const lb = isLast(b);
    if (la !== lb) return la ? 1 : -1;
    return name(a).localeCompare(name(b), 'sk', { sensitivity: 'base' });
  });
}
