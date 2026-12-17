"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau, exigerMembre } from "@/lib/auth";
import { CATEGORIES_PRODUIT, type CategorieProduit } from "@/lib/buvette";
import { lireContexte } from "@/lib/contexte";
import { eurosVersCentimes } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

function texte(f: FormData, cle: string) {
  return String(f.get(cle) ?? "").trim();
}

/** Entier positif facultatif : "" donne null, une valeur invalide donne NaN. */
function entierFacultatif(f: FormData, cle: string) {
  const t = texte(f, cle);
  if (!t) return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 0 && n <= 100000 ? n : Number.NaN;
}

function rafraichir() {
  revalidatePath("/buvette", "layout");
}

export async function enregistrerProduit(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours." };
  const id = texte(f, "id");
  const nom = texte(f, "nom");
  const categorie = texte(f, "categorie") as CategorieProduit;
  const prix = eurosVersCentimes(texte(f, "prix"));
  const seuil = entierFacultatif(f, "seuil");
  const prevu = entierFacultatif(f, "prevu");
  const stockInitial = entierFacultatif(f, "stock");
  const ordre = Number(texte(f, "ordre") || "0");
  if (!nom) return { erreur: "Indiquez le nom du produit." };
  if (!CATEGORIES_PRODUIT.includes(categorie)) return { erreur: "Choisissez une catégorie." };
  if (prix == null || Number.isNaN(prix) || prix < 0) return { erreur: "Prix invalide (exemple : 1,50)." };
  if ([seuil, prevu, stockInitial].some((n) => Number.isNaN(n))) return { erreur: "Les quantités sont des nombres entiers positifs." };
  if (!Number.isInteger(ordre)) return { erreur: "Ordre invalide (nombre entier)." };

  const valeurs = { nom, categorie, prix_cents: prix, seuil_alerte: seuil, stock_prevu: prevu, ordre };
  const supabase = await creerClientServeur();
  if (id) {
    const { error } = await supabase
      .from("produits")
      .update({ ...valeurs, actif: f.get("actif") === "on" })
      .eq("id", id)
      .eq("evenement_id", evenement.id);
    if (error) return { erreur: "Enregistrement impossible." };
    rafraichir();
    return { ok: "Produit enregistré." };
  }
  const { data, error } = await supabase
    .from("produits")
    .insert({ ...valeurs, evenement_id: evenement.id })
    .select("id")
    .single();
  if (error || !data) return { erreur: "Création impossible." };
  // Le stock de départ passe par le journal, comme un comptage.
  if (stockInitial != null) {
    await supabase.rpc("mouvement_stock", { p_produit_id: data.id, p_quantite: stockInitial, p_motif: "correction" });
  }
  rafraichir();
  return { ok: `Produit « ${nom} » ajouté.` };
}

export async function supprimerProduit(id: string): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { count } = await supabase.from("lignes_vente").select("id", { count: "exact", head: true }).eq("produit_id", id);
  if (count) return { erreur: "Ce produit a déjà été vendu : désactivez-le plutôt (case « Proposé à la caisse »)." };
  const { error } = await supabase.from("produits").delete().eq("id", id);
  if (error) return { erreur: "Suppression impossible." };
  rafraichir();
  return { ok: "Produit supprimé." };
}

/** Entrée de stock (courses) ou comptage. Ouvert à tous les membres, tracé dans le journal. */
export async function mouvementStock(produitId: string, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerMembre();
  const motif = texte(f, "motif") === "correction" ? "correction" : "entree";
  const quantite = entierFacultatif(f, "quantite");
  if (quantite == null || Number.isNaN(quantite)) return { erreur: "Indiquez une quantité (nombre entier)." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("mouvement_stock", { p_produit_id: produitId, p_quantite: quantite, p_motif: motif });
  if (error) return { erreur: error.code === "P0001" ? error.message : "Enregistrement impossible." };
  rafraichir();
  return { ok: `Stock : ${data}.` };
}

export async function ajouterComposant(produitId: string, _: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const composant = texte(f, "composant");
  const quantite = Number(texte(f, "quantite") || "1");
  if (!composant) return { erreur: "Choisissez un produit." };
  if (!Number.isInteger(quantite) || quantite < 1 || quantite > 20) return { erreur: "Quantité de 1 à 20." };
  const supabase = await creerClientServeur();
  const { error } = await supabase
    .from("produit_composants")
    .upsert({ produit_id: produitId, composant_id: composant, quantite }, { onConflict: "produit_id,composant_id" });
  if (error) return { erreur: error.code === "P0001" ? error.message : "Ajout impossible." };
  rafraichir();
  return {};
}

export async function retirerComposant(produitId: string, composantId: string) {
  await exigerBureau();
  const supabase = await creerClientServeur();
  await supabase.from("produit_composants").delete().eq("produit_id", produitId).eq("composant_id", composantId);
  rafraichir();
}
