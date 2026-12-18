"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerBureau, exigerMembre } from "@/lib/auth";
import { categorieFinale } from "@/lib/categorisation";
import { lireContexte } from "@/lib/contexte";
import { eurosVersCentimes } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";
import type { Database } from "@/lib/supabase/types";

type Insertion = Database["public"]["Tables"]["recompenses"]["Insert"];

function texte(f: FormData, cle: string) {
  return String(f.get(cle) ?? "").trim();
}

export async function enregistrerRecompense(id: string | null, _: EtatAction, f: FormData): Promise<EtatAction> {
  const membre = await exigerMembre();
  const { evenement, seuilSuperLotCents, categories } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours. Le bureau doit en créer un dans les réglages." };

  const nom = texte(f, "nom");
  const valeurCents = eurosVersCentimes(texte(f, "valeur"));
  const quantite = Number(texte(f, "quantite") || "1");
  const jeu = texte(f, "jeu") === "loto" ? ("loto" as const) : ("tombola" as const);
  const choixCategorie = texte(f, "categorie");

  if (!nom) return { erreur: "Indiquez le nom de la récompense." };
  if (Number.isNaN(valeurCents)) return { erreur: "Valeur invalide (exemple : 15 ou 12,50)." };
  if (!Number.isInteger(quantite) || quantite < 1 || quantite > 1000) return { erreur: "La quantité doit être un nombre entre 1 et 1000." };

  const { categorieId, forcee } = categorieFinale(
    { nom, valeurCents, categorieForcee: choixCategorie && choixCategorie !== "auto" ? choixCategorie : null },
    seuilSuperLotCents,
    categories,
  );

  const valeurs: Omit<Insertion, "evenement_id"> = {
    nom,
    valeur_cents: valeurCents,
    quantite,
    jeu,
    categorie_id: categorieId,
    categorie_forcee: forcee,
    collecte: texte(f, "collecte") === "recu" ? ("recu" as const) : ("a_recuperer" as const),
    notes: texte(f, "notes") || null,
    photo_path: texte(f, "photo_path") || null,
  };

  const supabase = await creerClientServeur();

  if (membre.role === "bureau") {
    valeurs.remerciement_envoye = f.get("remerciement") === "on";
    const choixDonateur = texte(f, "donateur");
    const nouveauDonateur = texte(f, "nouveau_donateur");
    if (choixDonateur === "nouveau" && nouveauDonateur) {
      const { data, error } = await supabase.from("donateurs").insert({ nom: nouveauDonateur }).select("id").single();
      if (error || !data) return { erreur: "Impossible de créer le donateur." };
      valeurs.donateur_id = data.id;
    } else {
      valeurs.donateur_id = choixDonateur && choixDonateur !== "nouveau" ? choixDonateur : null;
    }
  }

  const { error } = id
    ? await supabase.from("recompenses").update(valeurs).eq("id", id)
    : await supabase.from("recompenses").insert({ ...valeurs, evenement_id: evenement.id });

  if (error) {
    return { erreur: error.code === "P0001" ? error.message : "Enregistrement impossible. Réessayez." };
  }

  revalidatePath("/recompenses");
  const suite = f.get("suite") === "nouvelle";
  redirect(suite ? `/recompenses/nouvelle?ok=${encodeURIComponent(nom)}` : `/recompenses?ok=${encodeURIComponent(nom)}`);
}

export async function supprimerRecompense(id: string, _: EtatAction): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("recompenses").delete().eq("id", id);
  if (error) return { erreur: error.code === "P0001" ? error.message : "Suppression impossible." };
  revalidatePath("/recompenses");
  redirect("/recompenses");
}
