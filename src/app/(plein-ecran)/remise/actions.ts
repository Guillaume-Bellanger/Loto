"use server";

import { exigerMembre } from "@/lib/auth";
import { codeValide, normaliserCode } from "@/lib/codes";
import { lireContexte } from "@/lib/contexte";
import { urlsPhotos } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";

export type Lot = { nom: string; photoUrl: string | null; categorie: string | null };

export type ResultatCode =
  | { statut: "libre"; code: string; lot: Lot }
  | { statut: "remis"; code: string; lot: Lot; remiseLe: string; remisePar: string | null }
  | { statut: "deja_remise"; code: string; lot: Lot; remiseLe: string; remisePar: string | null }
  | { statut: "inconnu"; code: string }
  | { statut: "erreur"; code: string; message: string };

export type Remise = { code: string; nom: string; remiseLe: string; remisePar: string | null };

async function lot(recompenseId: string): Promise<Lot> {
  const supabase = await creerClientServeur();
  const { categories } = await lireContexte();
  const { data: r } = await supabase.from("recompenses").select("nom, photo_path, categorie_id").eq("id", recompenseId).single();
  const photos = await urlsPhotos([r?.photo_path ?? null]);
  const c = categories.find((x) => x.id === r?.categorie_id);
  return {
    nom: r?.nom ?? "Récompense",
    photoUrl: r?.photo_path ? (photos.get(r.photo_path) ?? null) : null,
    categorie: c ? `${c.lettre}, ${c.nom}` : null,
  };
}

/** Consulte un code sans le remettre. */
export async function consulterCode(saisie: string): Promise<ResultatCode> {
  await exigerMembre();
  const code = normaliserCode(saisie);
  if (!codeValide(code)) return { statut: "inconnu", code };
  const { evenement } = await lireContexte();
  if (!evenement) return { statut: "erreur", code, message: "Aucun événement en cours." };

  const supabase = await creerClientServeur();
  const { data: e } = await supabase
    .from("enveloppes")
    .select("recompense_id, statut, remise_le, remise_par_nom")
    .eq("evenement_id", evenement.id)
    .eq("code", code)
    .maybeSingle();
  if (!e) return { statut: "inconnu", code };

  if (e.statut === "remise") {
    return { statut: "deja_remise", code, lot: await lot(e.recompense_id), remiseLe: e.remise_le!, remisePar: e.remise_par_nom };
  }
  return { statut: "libre", code, lot: await lot(e.recompense_id) };
}

/** Remet le lot (fonction atomique en base : un code ne peut être remis qu'une fois). */
export async function remettre(code: string): Promise<ResultatCode> {
  await exigerMembre();
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("claim_envelope", { p_code: code });
  if (error || !data) return { statut: "erreur", code, message: "La remise n'a pas pu être enregistrée. Vérifiez le réseau et réessayez." };

  const r = data as { statut: "ok" | "deja_remise" | "inconnu"; code: string; recompense_id?: string; remise_le?: string; remise_par_nom?: string | null };
  if (r.statut === "inconnu") return { statut: "inconnu", code: r.code };
  const infos = { code: r.code, lot: await lot(r.recompense_id!), remiseLe: r.remise_le!, remisePar: r.remise_par_nom ?? null };
  return r.statut === "ok" ? { statut: "remis", ...infos } : { statut: "deja_remise", ...infos };
}

/** Dernières remises de l'événement (tous bénévoles). */
export async function dernieresRemises(): Promise<Remise[]> {
  await exigerMembre();
  const { evenement } = await lireContexte();
  if (!evenement) return [];
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("enveloppes")
    .select("code, remise_le, remise_par_nom, recompenses(nom)")
    .eq("evenement_id", evenement.id)
    .eq("statut", "remise")
    .order("remise_le", { ascending: false })
    .limit(15);
  return (data ?? []).map((e) => ({ code: e.code ?? "", nom: e.recompenses?.nom ?? "", remiseLe: e.remise_le!, remisePar: e.remise_par_nom }));
}
