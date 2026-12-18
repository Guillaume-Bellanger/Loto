"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { eurosVersCentimes } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

export async function enregistrerFinDeSoiree(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours." };

  const texteEnveloppes = String(f.get("enveloppes") ?? "").trim();
  const enveloppes = texteEnveloppes ? Number(texteEnveloppes) : null;
  if (enveloppes != null && (!Number.isInteger(enveloppes) || enveloppes < 0 || enveloppes > 100000)) {
    return { erreur: "Nombre d'enveloppes invalide (nombre entier)." };
  }
  const texteLoto = String(f.get("loto") ?? "").trim();
  const loto = texteLoto ? eurosVersCentimes(texteLoto) : null;
  if (loto != null && (Number.isNaN(loto) || loto < 0)) return { erreur: "Montant du loto invalide (exemple : 450 ou 450,50)." };

  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("evenements")
    .update({ enveloppes_vendues: enveloppes, loto_hors_app_cents: loto })
    .eq("id", evenement.id);
  if (error) return { erreur: "Enregistrement impossible." };
  revalidatePath("/", "layout");
  return { ok: "Chiffres enregistrés." };
}
