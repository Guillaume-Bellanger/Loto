"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

const t = (f: FormData, c: string) => String(f.get(c) ?? "").trim() || null;

export async function enregistrerDonateur(id: string | null, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const nom = t(f, "nom");
  if (!nom) return { erreur: "Indiquez le nom du donateur." };
  const valeurs = { nom, contact: t(f, "contact"), telephone: t(f, "telephone"), email: t(f, "email"), adresse: t(f, "adresse"), notes: t(f, "notes") };
  const supabase = await creerClientServeur();
  const { error } = id ? await supabase.from("donateurs").update(valeurs).eq("id", id) : await supabase.from("donateurs").insert(valeurs);
  if (error) return { erreur: "Enregistrement impossible." };
  revalidatePath("/donateurs");
  return { ok: id ? "Donateur enregistré." : `« ${nom} » ajouté.` };
}

export async function marquerRemercie(donateurId: string, envoye: boolean) {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return;
  const supabase = await creerClientServeur();
  await supabase.from("recompenses").update({ remerciement_envoye: envoye }).eq("donateur_id", donateurId).eq("evenement_id", evenement.id);
  revalidatePath("/donateurs");
  revalidatePath("/tableau-de-bord");
}
