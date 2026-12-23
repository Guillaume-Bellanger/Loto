import { zeroParMode, type Mode } from "./modes";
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
  mode_paiement: Mode;
  total_cents: number;
  annulee: boolean;
  /** nb_cartons : total de la ligne (cartons de la formule × quantité), déjà calculé en base. */
  lignes_vente: { nb_cartons: number }[];
};

/** Bilan des ventes de cartons (les ventes annulées sont ignorées). */
export function bilanCartons(ventes: VentePourBilan[]) {
  const parMode = zeroParMode();
  let nbVentes = 0;
  let cartons = 0;
  let totalCents = 0;
  let offertCents = 0;
  for (const v of ventes) {
    if (v.annulee) continue;
    nbVentes++;
    // Les cartons offerts sortent du stock mais ne rapportent rien.
    if (v.mode_paiement === "offert") offertCents += v.total_cents;
    else {
      totalCents += v.total_cents;
      parMode[v.mode_paiement] += v.total_cents;
    }
    for (const l of v.lignes_vente) cartons += l.nb_cartons;
  }
  return { nbVentes, cartons, totalCents, parMode, offertCents };
}

/**
 * Stock de cartons : ce qui reste et s'il faut alerter.
 * null quand le stock n'est pas suivi. Alerte à 10 % du stock, et au moins à 10 cartons.
 */
export function etatStockCartons(stock: number | null | undefined, sortis: number) {
  if (stock == null) return null;
  const reste = stock - sortis;
  return { stock, sortis, reste, alerte: reste <= Math.max(10, Math.ceil(stock * 0.1)) };
}

/** Phrase courte pour la caisse et le tableau de bord. */
export function texteStockCartons(e: NonNullable<ReturnType<typeof etatStockCartons>>) {
  if (e.reste <= 0) return `Plus de cartons en stock (${e.sortis} sortis sur ${e.stock})`;
  return `Reste ${e.reste} carton${e.reste > 1 ? "s" : ""} sur ${e.stock}`;
}
