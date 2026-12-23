/**
 * Journal de l'événement : ventes des caisses et paiements des repas,
 * dans l'ordre chronologique, pour la compta du soir.
 */
import { MODES_ENCAISSES, zeroParMode, type Mode, type ParMode } from "./modes";

export type SourceJournal = "cartons" | "buvette" | "repas";
export const SOURCES_JOURNAL: SourceJournal[] = ["cartons", "buvette", "repas"];
export const NOM_SOURCE: Record<SourceJournal, string> = { cartons: "Cartons", buvette: "Buvette", repas: "Repas" };

export type VenteJournal = {
  id: string;
  caisse: "cartons" | "buvette";
  mode_paiement: Mode;
  total_cents: number;
  vendu_le: string;
  cree_par_nom: string | null;
  annulee: boolean;
  annulee_le: string | null;
  annulateur: { nom: string } | null;
  lignes_vente: { libelle: string; quantite: number }[];
};

export type RepasJournal = {
  id: string;
  nom: string;
  couverts: number;
  montant_cents: number;
  paye: boolean;
  mode_paiement: Mode | null;
  paye_le: string | null;
  paye_par_nom: string | null;
};

export type EntreeJournal = {
  id: string;
  quand: string;
  source: SourceJournal;
  description: string;
  montantCents: number;
  mode: Mode;
  par: string | null;
  annulee: boolean;
  annulation: string | null;
};

export type FiltresJournal = { source?: SourceJournal; mode?: Mode };

export function construireJournal(ventes: VenteJournal[], repas: RepasJournal[], filtres: FiltresJournal = {}) {
  const entrees: EntreeJournal[] = [
    ...ventes.map((v) => ({
      id: v.id,
      quand: v.vendu_le,
      source: v.caisse,
      description: v.lignes_vente.map((l) => `${l.quantite} × ${l.libelle}`).join(", "),
      montantCents: v.total_cents,
      mode: v.mode_paiement,
      par: v.cree_par_nom,
      annulee: v.annulee,
      annulation: v.annulee ? (v.annulateur?.nom ?? "") : null,
    })),
    // Un repas entre au journal quand il est payé et qu'on sait quand.
    ...repas
      .filter((r) => r.paye && r.paye_le && r.mode_paiement)
      .map((r) => ({
        id: r.id,
        quand: r.paye_le!,
        source: "repas" as const,
        description: `${r.nom}, ${r.couverts} couvert${r.couverts > 1 ? "s" : ""}`,
        montantCents: r.montant_cents,
        mode: r.mode_paiement!,
        par: r.paye_par_nom,
        annulee: false,
        annulation: null,
      })),
  ]
    .filter((e) => (!filtres.source || e.source === filtres.source) && (!filtres.mode || e.mode === filtres.mode))
    .sort((a, b) => a.quand.localeCompare(b.quand) || a.id.localeCompare(b.id));

  const parMode: ParMode = zeroParMode();
  let offertCents = 0;
  let nb = 0;
  for (const e of entrees) {
    if (e.annulee) continue;
    nb++;
    if (e.mode === "offert") offertCents += e.montantCents;
    else parMode[e.mode] += e.montantCents;
  }
  const totalCents = MODES_ENCAISSES.reduce((s, m) => s + parMode[m], 0);
  return { entrees, nb, nbAnnulees: entrees.length - nb, totalCents, parMode, offertCents };
}
