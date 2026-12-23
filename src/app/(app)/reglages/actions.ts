"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { eurosVersCentimes } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

function texte(f: FormData, cle: string) {
  return String(f.get(cle) ?? "").trim();
}

function rafraichir() {
  revalidatePath("/", "layout");
}

export async function enregistrerEvenement(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const id = texte(f, "id");
  const nom = texte(f, "nom");
  const prix = eurosVersCentimes(texte(f, "prix"));
  if (!nom) return { erreur: "Indiquez le nom de l'événement." };
  if (prix == null || Number.isNaN(prix)) return { erreur: "Prix de l'enveloppe invalide (exemple : 2 ou 2,50)." };
  const saisieCartons = texte(f, "cartons");
  const cartons = saisieCartons === "" ? null : Number(saisieCartons);
  if (cartons != null && (!Number.isInteger(cartons) || cartons < 0)) return { erreur: "Nombre de cartons invalide (exemple : 500)." };

  const valeurs = {
    nom,
    date_evenement: texte(f, "date") || null,
    type: texte(f, "type") || null,
    prix_enveloppe_cents: prix,
    cartons_stock: cartons,
  };
  const supabase = await creerClientServeur();

  if (id) {
    const { error } = await supabase.from("evenements").update(valeurs).eq("id", id);
    if (error) return { erreur: "Enregistrement impossible. Réessayez." };
    rafraichir();
    return { ok: "Événement enregistré." };
  }

  const { data, error } = await supabase.from("evenements").insert(valeurs).select("id").single();
  if (error || !data) return { erreur: "Création impossible. Réessayez." };
  await supabase.from("reglages").update({ evenement_courant_id: data.id }).eq("id", true);
  rafraichir();
  return { ok: "Événement créé et choisi comme événement en cours." };
}

export async function choisirEvenement(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("reglages").update({ evenement_courant_id: texte(f, "id") || null }).eq("id", true);
  if (error) return { erreur: "Changement impossible." };
  rafraichir();
  return { ok: "Événement en cours changé." };
}

export async function enregistrerSeuil(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const seuil = eurosVersCentimes(texte(f, "seuil"));
  if (seuil == null || Number.isNaN(seuil) || seuil <= 0) return { erreur: "Seuil invalide (exemple : 100)." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("reglages").update({ seuil_super_lot_cents: seuil }).eq("id", true);
  if (error) return { erreur: "Enregistrement impossible." };
  rafraichir();
  return { ok: "Seuil enregistré. Il s'applique aux récompenses créées ou modifiées à partir de maintenant." };
}

export async function enregistrerCategorie(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const id = texte(f, "id");
  const lettre = texte(f, "lettre").toUpperCase();
  const nom = texte(f, "nom");
  const priorite = Number(texte(f, "priorite") || "100");
  if (!/^[A-Z]$/.test(lettre)) return { erreur: "La lettre doit être une seule lettre de A à Z." };
  if (!nom) return { erreur: "Indiquez le nom de la catégorie." };
  if (!Number.isInteger(priorite) || priorite < 0) return { erreur: "Priorité invalide (nombre entier)." };

  const supabase = await creerClientServeur();
  const { error } = id
    ? await supabase.from("categories").update({ lettre, nom, priorite }).eq("id", id)
    : await supabase.from("categories").insert({ lettre, nom, priorite });
  if (error) {
    return { erreur: error.code === "23505" ? `La lettre ${lettre} est déjà utilisée.` : "Enregistrement impossible." };
  }
  rafraichir();
  return { ok: id ? "Catégorie enregistrée." : `Catégorie ${lettre} ajoutée.` };
}

export async function ajouterMotCle(categorieId: string, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const mots = texte(f, "mot")
    .split(",")
    .map((m) => m.trim().toLowerCase())
    .filter(Boolean);
  if (mots.length === 0) return { erreur: "Saisissez un mot-clé." };
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("mots_cles")
    .upsert(mots.map((mot) => ({ categorie_id: categorieId, mot })), { onConflict: "categorie_id,mot", ignoreDuplicates: true });
  if (error) return { erreur: "Ajout impossible." };
  rafraichir();
  return {};
}

export async function supprimerMotCle(categorieId: string, mot: string) {
  await exigerBureau();
  const supabase = await creerClientServeur();
  await supabase.from("mots_cles").delete().eq("categorie_id", categorieId).eq("mot", mot);
  rafraichir();
}

export async function enregistrerFormule(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const id = texte(f, "id");
  const nom = texte(f, "nom");
  const nbCartons = Number(texte(f, "nb_cartons"));
  const prix = eurosVersCentimes(texte(f, "prix"));
  const ordre = Number(texte(f, "ordre") || "0");
  if (!nom) return { erreur: "Indiquez le nom de la formule (exemple : 3 cartons)." };
  if (!Number.isInteger(nbCartons) || nbCartons < 1 || nbCartons > 100) return { erreur: "Nombre de cartons invalide (de 1 à 100)." };
  if (prix == null || Number.isNaN(prix) || prix <= 0) return { erreur: "Prix invalide (exemple : 5 ou 12,50)." };
  if (!Number.isInteger(ordre)) return { erreur: "Ordre invalide (nombre entier)." };

  const valeurs = { nom, nb_cartons: nbCartons, prix_cents: prix, ordre, actif: id ? f.get("actif") === "on" : true };
  const supabase = await creerClientServeur();
  const { error } = id
    ? await supabase.from("formules_cartons").update(valeurs).eq("id", id)
    : await supabase.from("formules_cartons").insert(valeurs);
  if (error) return { erreur: "Enregistrement impossible." };
  rafraichir();
  return { ok: id ? "Formule enregistrée." : `Formule « ${nom} » ajoutée.` };
}
