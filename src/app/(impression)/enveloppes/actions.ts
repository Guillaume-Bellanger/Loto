"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

export async function marquerImprimees(ids: string[], _: EtatAction): Promise<EtatAction> {
  await exigerBureau();
  if (ids.length === 0) return { erreur: "Aucune enveloppe à marquer." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("marquer_imprimees", { p_ids: ids });
  if (error) return { erreur: "Impossible de marquer les enveloppes. Réessayez." };
  revalidatePath("/", "layout");
  return { ok: `${data} enveloppe(s) marquée(s) comme imprimée(s).` };
}
