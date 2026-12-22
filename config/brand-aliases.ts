// Zobrazovaný názov značky podľa kľúča (kľúč = názov bez diakritiky, medzier a znakov, malými písmenami).
// Rôzne zápisy jednej značky (De'Longhi, DeLonghi, De Longhi) majú rovnaký kľúč – zlúčia sa samy;
// tu sa určí len, ako sa značka zobrazí. Značky, ktoré tu nie sú, sa zobrazia tak, ako prišli prvýkrát.
// Aliasy medzi rôznymi kľúčmi (napr. "Tchibo Cafissimo" → "Cafissimo") sa zapisujú do BRAND_MERGE.

export const BRAND_NAMES: Record<string, string> = {
  delonghi: "De'Longhi",
  coffeein: 'COFFEEIN',
  milenialcafe: 'Milenial Cafe',
  durgol: 'durgol',
};

/** Kľúč → kľúč, pod ktorý sa značka zlúči. */
export const BRAND_MERGE: Record<string, string> = {};
