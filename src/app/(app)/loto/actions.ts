"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { RANGS, type Rang } from "@/lib/loto";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

function rafraichir() {
  revalidatePath("/loto", "layout");
}

function messageErreur(error: { code?: string; message: string }) {
  if (error.code === "23505") return "Ce numéro de partie existe déjà.";
  if (error.code === "P0001") return error.message;
  return "Enregistrement impossible. Réessayez.";
}

export async function enregistrerPartie(id: string | null, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours." };
  const numero = Number(f.get("numero"));
  const nom = String(f.get("nom") ?? "").trim() || null;
  if (!Number.isInteger(numero) || numero < 1) return { erreur: "Numéro invalide (nombre entier à partir de 1)." };

  const supabase = await creerClientServeur();
  if (id) {
    const { error } = await supabase.from("parties").update({ numero, nom }).eq("id", id);
    if (error) return { erreur: messageErreur(error) };
    rafraichir();
    return { ok: "Partie enregistrée." };
  }
  const { data, error } = await supabase.from("parties").insert({ evenement_id: evenement.id, numero, nom }).select("id").single();
  if (error || !data) return { erreur: error ? messageErreur(error) : "Création impossible." };
  rafraichir();
  redirect(`/loto/parties/${data.id}`);
}

export async function supprimerPartie(id: string, _: EtatAction): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("parties").delete().eq("id", id);
  if (error) return { erreur: error.code === "P0001" ? "Un lot de cette partie a déjà été remis : suppression impossible." : "Suppression impossible." };
  rafraichir();
  redirect("/loto");
}

export async function ajouterLot(partieId: string, rang: Rang, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  if (!RANGS.includes(rang)) return { erreur: "Rang inconnu." };
  const recompenseId = String(f.get("recompense") ?? "");
  if (!recompenseId) return { erreur: "Choisissez une récompense." };
  const supabase = await creerClientServeur();
  const { data: existants } = await supabase.from("lots_partie").select("ordre").eq("partie_id", partieId).eq("rang", rang);
  const ordre = Math.max(0, ...(existants ?? []).map((l) => l.ordre)) + 1;
  const { error } = await supabase.from("lots_partie").insert({ partie_id: partieId, recompense_id: recompenseId, rang, ordre });
  if (error) return { erreur: messageErreur(error) };
  rafraichir();
  return {};
}

export async function retirerLot(lotId: string, _: EtatAction): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("lots_partie").delete().eq("id", lotId);
  if (error) return { erreur: messageErreur(error) };
  rafraichir();
  return {};
}

export async function annulerRemiseLot(lotId: string, _: EtatAction): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("annuler_remise_lot", { p_lot_id: lotId });
  if (error) return { erreur: "Annulation impossible." };
  rafraichir();
  return { ok: "Remise annulée." };
}
