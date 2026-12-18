"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerBureau } from "@/lib/auth";
import { categoriser } from "@/lib/categorisation";
import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";
import { normaliserTexte } from "@/lib/texte";

const schema = z
  .array(
    z.object({
      nom: z.string().trim().min(1).max(160),
      quantite: z.number().int().min(1).max(1000),
      valeurCents: z.number().int().min(0).nullable(),
      donateur: z.string().trim().max(120).nullable(),
      jeu: z.enum(["tombola", "loto"]),
      notes: z.string().max(2000).nullable(),
    }),
  )
  .min(1)
  .max(2000);

export async function importerRecompenses(lignes: unknown): Promise<{ erreur?: string; importees?: number; donateursCrees?: number }> {
  await exigerBureau();
  const verif = schema.safeParse(lignes);
  if (!verif.success) return { erreur: "Données invalides. Rechargez le fichier." };
  const { evenement, seuilSuperLotCents, categories } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours." };

  const supabase = await creerClientServeur();

  // Donateurs : rapprochés par nom (sans accents ni majuscules), créés s'ils n'existent pas.
  const { data: existants } = await supabase.from("donateurs").select("id, nom");
  const parNom = new Map((existants ?? []).map((d) => [normaliserTexte(d.nom), d.id]));
  const nouveaux = [...new Map(verif.data.filter((l) => l.donateur).map((l) => [normaliserTexte(l.donateur!), l.donateur!])).entries()].filter(
    ([cle]) => !parNom.has(cle),
  );
  if (nouveaux.length > 0) {
    const { data: crees, error } = await supabase
      .from("donateurs")
      .insert(nouveaux.map(([, nom]) => ({ nom })))
      .select("id, nom");
    if (error) return { erreur: "Création des donateurs impossible." };
    for (const d of crees ?? []) parNom.set(normaliserTexte(d.nom), d.id);
  }

  const aInserer = verif.data.map((l) => ({
    evenement_id: evenement.id,
    nom: l.nom,
    quantite: l.quantite,
    valeur_cents: l.valeurCents,
    jeu: l.jeu,
    notes: l.notes,
    categorie_id: categoriser(l.nom, l.valeurCents, seuilSuperLotCents, categories).categorieId,
    donateur_id: l.donateur ? (parNom.get(normaliserTexte(l.donateur)) ?? null) : null,
  }));

  const { error } = await supabase.from("recompenses").insert(aInserer);
  if (error) return { erreur: "Import impossible. Aucune récompense n'a été ajoutée." };

  revalidatePath("/recompenses");
  return { importees: aInserer.length, donateursCrees: nouveaux.length };
}
