import "server-only";
import { exemplairesLibres, type Rang } from "@/lib/loto";
import { creerClientServeur } from "@/lib/supabase/server";

export type LotPartie = {
  id: string;
  partieId: string;
  rang: Rang;
  ordre: number;
  recompenseId: string;
  nom: string;
  valeurCents: number | null;
  photoPath: string | null;
  remis: boolean;
  remisLe: string | null;
  remisPar: string | null;
  gagnant: string | null;
};

export type Partie = { id: string; numero: number; nom: string | null; terminee: boolean; lots: LotPartie[] };

export type RecompenseLoto = { id: string; nom: string; quantite: number; valeurCents: number | null; libres: number };

/** Parties de l'événement avec leurs lots, et récompenses loto avec leurs exemplaires libres. */
export async function lireLoto(evenementId: string): Promise<{ parties: Partie[]; recompenses: RecompenseLoto[] }> {
  const supabase = await creerClientServeur();
  const [{ data: parties }, { data: lots }, { data: recompenses }] = await Promise.all([
    supabase.from("parties").select("id, numero, nom, terminee").eq("evenement_id", evenementId).order("numero"),
    supabase
      .from("lots_partie")
      .select("id, partie_id, rang, ordre, recompense_id, remis, remis_le, remis_par_nom, gagnant, parties!inner(evenement_id), recompenses(nom, valeur_cents, photo_path)")
      .eq("parties.evenement_id", evenementId)
      .order("ordre"),
    supabase.from("recompenses").select("id, nom, quantite, valeur_cents").eq("evenement_id", evenementId).eq("jeu", "loto").order("nom"),
  ]);

  const tousLots: LotPartie[] = (lots ?? []).map((l) => ({
    id: l.id,
    partieId: l.partie_id,
    rang: l.rang,
    ordre: l.ordre,
    recompenseId: l.recompense_id,
    nom: l.recompenses?.nom ?? "",
    valeurCents: l.recompenses?.valeur_cents ?? null,
    photoPath: l.recompenses?.photo_path ?? null,
    remis: l.remis,
    remisLe: l.remis_le,
    remisPar: l.remis_par_nom,
    gagnant: l.gagnant,
  }));

  const affectations = new Map<string, number>();
  for (const l of tousLots) affectations.set(l.recompenseId, (affectations.get(l.recompenseId) ?? 0) + 1);

  return {
    parties: (parties ?? []).map((p) => ({ ...p, lots: tousLots.filter((l) => l.partieId === p.id) })),
    recompenses: (recompenses ?? []).map((r) => ({
      id: r.id,
      nom: r.nom,
      quantite: r.quantite,
      valeurCents: r.valeur_cents,
      libres: exemplairesLibres(r.quantite, affectations.get(r.id) ?? 0),
    })),
  };
}
