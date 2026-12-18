import "server-only";
import { cache } from "react";
import { creerClientServeur } from "@/lib/supabase/server";
import type { CategorieAvecMots } from "@/lib/categorisation";
import type { Database } from "@/lib/supabase/types";

export type Evenement = Database["public"]["Tables"]["evenements"]["Row"];

export type Contexte = {
  evenement: Evenement | null;
  seuilSuperLotCents: number;
  categories: CategorieAvecMots[];
};

/** Réglages, événement courant et catégories avec leurs mots-clés (une lecture par requête). */
export const lireContexte = cache(async (): Promise<Contexte> => {
  const supabase = await creerClientServeur();
  const [{ data: reglages }, { data: categories }, { data: mots }] = await Promise.all([
    supabase.from("reglages").select("seuil_super_lot_cents, evenement_courant_id").maybeSingle(),
    supabase.from("categories").select("id, lettre, nom, priorite, super_lot").order("lettre"),
    supabase.from("mots_cles").select("categorie_id, mot").order("mot"),
  ]);

  let evenement: Evenement | null = null;
  if (reglages?.evenement_courant_id) {
    const { data } = await supabase.from("evenements").select("*").eq("id", reglages.evenement_courant_id).maybeSingle();
    evenement = data;
  }

  return {
    evenement,
    seuilSuperLotCents: reglages?.seuil_super_lot_cents ?? 10000,
    categories: (categories ?? []).map((c) => ({
      ...c,
      mots: (mots ?? []).filter((m) => m.categorie_id === c.id).map((m) => m.mot),
    })),
  };
});
