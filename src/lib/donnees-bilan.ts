import "server-only";
import { calculerBilan } from "./bilan";
import type { Evenement } from "./contexte";
import { lireTout } from "./pagination";
import { creerClientServeur } from "./supabase/server";

/** Données du bilan d'un événement (à appeler pour le bureau : la RLS limite sinon les ventes et réservations). */
export async function lireBilan(evenement: Evenement) {
  const supabase = await creerClientServeur();
  const id = evenement.id;
  const [ventes, reservations, enveloppes, lots] = await Promise.all([
    lireTout((d, f) =>
      supabase
        .from("ventes")
        .select("id, caisse, mode_paiement, total_cents, annulee, vendu_le, cree_par_nom, lignes_vente(libelle, quantite, prix_unitaire_cents)")
        .eq("evenement_id", id)
        .order("vendu_le")
        .range(d, f),
    ),
    lireTout((d, f) =>
      supabase
        .from("reservations")
        .select("nom, couverts, montant_cents, paye, mode_paiement, paye_par_nom, arrive")
        .eq("evenement_id", id)
        .order("nom")
        .range(d, f),
    ),
    lireTout((d, f) =>
      supabase.from("enveloppes").select("recompenses(valeur_cents)").eq("evenement_id", id).eq("statut", "remise").range(d, f),
    ),
    lireTout((d, f) =>
      supabase
        .from("lots_partie")
        .select("recompenses(valeur_cents), parties!inner(evenement_id)")
        .eq("parties.evenement_id", id)
        .eq("remis", true)
        .range(d, f),
    ),
  ]);

  const bilan = calculerBilan({
    prixEnveloppeCents: evenement.prix_enveloppe_cents,
    enveloppesVendues: evenement.enveloppes_vendues,
    lotoHorsAppCents: evenement.loto_hors_app_cents,
    ventes,
    reservations,
    lotsTombolaRemis: enveloppes.map((e) => e.recompenses?.valeur_cents ?? null),
    lotsLotoRemis: lots.map((l) => l.recompenses?.valeur_cents ?? null),
  });
  return { bilan, ventes, reservations };
}
