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

export type VentePourBilan = {
  mode_paiement: "cb" | "especes" | "cheque";
  total_cents: number;
  annulee: boolean;
  /** nb_cartons : total de la ligne (cartons de la formule × quantité), déjà calculé en base. */
  lignes_vente: { nb_cartons: number }[];
};

/** Bilan des ventes de cartons (les ventes annulées sont ignorées). */
export function bilanCartons(ventes: VentePourBilan[]) {
  const parMode = { cb: 0, especes: 0, cheque: 0 };
  let nbVentes = 0;
  let cartons = 0;
  let totalCents = 0;
  for (const v of ventes) {
    if (v.annulee) continue;
    nbVentes++;
    totalCents += v.total_cents;
    parMode[v.mode_paiement] += v.total_cents;
    for (const l of v.lignes_vente) cartons += l.nb_cartons;
  }
  return { nbVentes, cartons, totalCents, parMode };
}
