"use server";

import { revalidatePath } from "next/cache";
import { exigerMembre } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";

export type ResultatLot = { statut: "ok" | "deja_remis" | "inconnu" | "erreur"; remisPar?: string | null; message?: string };

export async function remettreLot(lotId: string, gagnant: string): Promise<ResultatLot> {
  await exigerMembre();
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("remettre_lot", { p_lot_id: lotId, p_gagnant: gagnant });
  if (error || !data) return { statut: "erreur", message: "La remise n'a pas pu être enregistrée. Vérifiez le réseau." };
  revalidatePath("/loto", "layout");
  const r = data as { statut: "ok" | "deja_remis" | "inconnu"; remis_par_nom?: string | null };
  return { statut: r.statut, remisPar: r.remis_par_nom };
}

export async function terminerPartie(partieId: string, terminee: boolean): Promise<{ erreur?: string }> {
  await exigerMembre();
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("terminer_partie", { p_partie_id: partieId, p_terminee: terminee });
  if (error) return { erreur: "Impossible de changer la partie." };
  revalidatePath("/loto", "layout");
  return {};
}
