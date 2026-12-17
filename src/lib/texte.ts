/**
 * Normalise un texte pour la recherche : minuscules, sans accents, apostrophes unifiées,
 * tirets et ponctuation transformés en espaces.
 */
export function normaliserTexte(texte: string): string {
  return texte
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim();
}
