"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerBureau, exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { eurosVersCentimes } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { EtatAction } from "@/components/formulaire";

// Un repas ne se note pas « offert » (refusé aussi par la base).
const MODES = ["cb", "especes", "cheque", "helloasso"] as const;
type Mode = (typeof MODES)[number];

function texte(f: FormData, cle: string) {
  return String(f.get(cle) ?? "").trim();
}

function rafraichir() {
  revalidatePath("/repas", "layout");
}

export async function enregistrerMenu(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return { erreur: "Aucun événement en cours." };
  const id = texte(f, "id");
  const nom = texte(f, "nom");
  const prix = eurosVersCentimes(texte(f, "prix"));
  const ordre = Number(texte(f, "ordre") || "0");
  if (!nom) return { erreur: "Indiquez le nom du menu (exemple : Adulte)." };
  if (prix == null || Number.isNaN(prix) || prix < 0) return { erreur: "Prix invalide (exemple : 15)." };
  if (!Number.isInteger(ordre)) return { erreur: "Ordre invalide." };
  const supabase = await creerClientServeur();
  const { error } = id
    ? await supabase.from("menus_repas").update({ nom, prix_cents: prix, ordre, actif: f.get("actif") === "on" }).eq("id", id)
    : await supabase.from("menus_repas").insert({ evenement_id: evenement.id, nom, prix_cents: prix, ordre });
  if (error) return { erreur: "Enregistrement impossible." };
  rafraichir();
  return { ok: id ? "Menu enregistré." : `Menu « ${nom} » ajouté.` };
}

const schemaReservation = z.object({
  id: z.string().uuid().or(z.literal("")),
  nom: z.string().trim().min(1, "Indiquez le nom de la réservation.").max(120, "Nom trop long."),
  telephone: z.string().trim().max(40, "Téléphone trop long."),
  email: z.union([z.literal(""), z.string().trim().email("Adresse mail invalide.").max(200)]),
  notes: z.string().trim().max(1000, "Notes trop longues."),
  paye: z.boolean(),
  mode: z.enum(MODES).nullable(),
});

export async function enregistrerReservation(_: EtatAction, f: FormData): Promise<EtatAction> {
  await exigerBureau();
  const mode = texte(f, "mode");
  const donnees = schemaReservation.safeParse({
    id: texte(f, "id"),
    nom: texte(f, "nom"),
    telephone: texte(f, "telephone"),
    email: texte(f, "email"),
    notes: texte(f, "notes"),
    paye: f.get("paye") === "on",
    mode: MODES.includes(mode as Mode) ? mode : null,
  });
  if (!donnees.success) return { erreur: donnees.error.issues[0].message };
  const d = donnees.data;
  if (d.paye && !d.mode) return { erreur: "Payé : indiquez le mode de paiement." };

  const lignes: { menu_id: string; quantite: number }[] = [];
  for (const [cle, valeur] of f.entries()) {
    if (!cle.startsWith("menu_")) continue;
    const quantite = Number(String(valeur).trim() || "0");
    if (!Number.isInteger(quantite) || quantite < 0 || quantite > 200) return { erreur: "Nombre de couverts invalide." };
    if (quantite > 0) lignes.push({ menu_id: cle.slice(5), quantite });
  }
  if (lignes.length === 0) return { erreur: "Indiquez au moins un couvert." };

  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("enregistrer_reservation", {
    p_id: d.id || (null as unknown as string),
    p_nom: d.nom,
    p_telephone: d.telephone,
    p_email: d.email,
    p_lignes: lignes,
    p_paye: d.paye,
    p_mode: (d.paye ? d.mode : null) as Mode,
    p_notes: d.notes,
  });
  if (error) return { erreur: error.code === "P0001" ? error.message : "Enregistrement impossible." };
  rafraichir();
  return { ok: d.id ? "Réservation enregistrée." : `Réservation de ${d.nom} ajoutée.` };
}

export async function supprimerReservation(id: string): Promise<EtatAction> {
  await exigerBureau();
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("reservations").delete().eq("id", id);
  if (error) return { erreur: "Suppression impossible." };
  rafraichir();
  return { ok: "Réservation supprimée." };
}

/** Pointage à l'accueil (tous les membres). */
export async function pointerArrivee(id: string, arrive: boolean, mode: Mode | null): Promise<EtatAction> {
  await exigerMembre();
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("pointer_arrivee", {
    p_reservation_id: id,
    p_arrive: arrive,
    ...(mode ? { p_mode: mode } : {}),
  });
  if (error) return { erreur: error.code === "P0001" ? error.message : "Pointage impossible. Vérifiez le réseau." };
  if (!data) return { erreur: "Réservation introuvable dans l'événement en cours." };
  rafraichir();
  return {};
}
