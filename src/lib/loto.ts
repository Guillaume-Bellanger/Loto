export const RANGS = ["quine", "double_quine", "carton_plein"] as const;
export type Rang = (typeof RANGS)[number];

export const NOM_RANG: Record<Rang, string> = {
  quine: "Quine",
  double_quine: "Double quine",
  carton_plein: "Carton plein",
};

export function titrePartie(p: { numero: number; nom: string | null }) {
  return p.nom?.trim() ? p.nom : `Partie ${p.numero}`;
}

/** Exemplaires encore libres d'une récompense loto (quantité moins affectations). */
export function exemplairesLibres(quantite: number, affectations: number) {
  return Math.max(0, quantite - affectations);
}

/** Prochaine partie : la première non terminée, dans l'ordre des numéros. */
export function prochainePartie<T extends { numero: number; terminee: boolean }>(parties: T[]): T | null {
  return parties.toSorted((a, b) => a.numero - b.numero).find((p) => !p.terminee) ?? null;
}
