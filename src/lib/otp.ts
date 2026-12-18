/** Garde uniquement les chiffres d'un code reçu par mail (copier-coller avec espaces, etc.). */
export function nettoyerCodeOtp(saisie: string, longueur = 6): string {
  return saisie.replace(/\D/g, "").slice(0, longueur);
}

/** Adresse mail normalisée (espaces retirés, minuscules). */
export function normaliserEmail(saisie: string): string {
  return saisie.trim().toLowerCase();
}

export function emailValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
