"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { emailValide, normaliserEmail } from "@/lib/otp";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/server";
import { urlSite } from "@/lib/url-site";

export type EtatNouvelleInvitation = { lien?: string; role?: string; equipe?: boolean; erreur?: string };

/** Durée du lien d'équipe : le maximum accepté par la base. */
const JOURS_EQUIPE = 60;

export async function creerInvitation(
  _: EtatNouvelleInvitation,
  formulaire: FormData,
): Promise<EtatNouvelleInvitation> {
  await exigerBureau();
  const type = formulaire.get("type");
  const equipe = type === "equipe";
  const role = type === "bureau" ? "bureau" : "benevole";
  const note = String(formulaire.get("note") ?? "").slice(0, 120);

  const supabase = await creerClientServeur();
  const { data: token, error } = await supabase.rpc("creer_invitation", {
    p_role: role,
    p_note: note || (equipe ? "Lien d'équipe" : ""),
    p_jours: equipe ? JOURS_EQUIPE : 7,
    p_reutilisable: equipe,
  });
  if (error || !token) return { erreur: "Impossible de créer l'invitation. Réessayez." };

  revalidatePath("/membres");
  return { lien: `${await urlSite()}/invitation/${token}`, role, equipe };
}

export async function supprimerInvitation(id: string) {
  await exigerBureau();
  const supabase = await creerClientServeur();
  await supabase.from("invitations").delete().eq("id", id);
  revalidatePath("/membres");
}

export async function modifierMembre(id: string, changement: { role?: "bureau" | "benevole"; actif?: boolean }) {
  const moi = await exigerBureau();
  if (id === moi.id) return { erreur: "Vous ne pouvez pas modifier votre propre accès." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("profils").update(changement).eq("id", id);
  revalidatePath("/membres");
  return error ? { erreur: error.message } : {};
}

/**
 * Corrige l'adresse mail d'un bénévole (adresse mal tapée à l'inscription).
 * Réservé aux bénévoles : un membre du bureau ne peut pas détourner le compte d'un autre membre du bureau.
 */
export async function corrigerEmail(id: string, saisie: string): Promise<{ erreur?: string; ok?: string }> {
  const moi = await exigerBureau();
  if (id === moi.id) return { erreur: "Vous ne pouvez pas modifier votre propre accès." };
  const email = normaliserEmail(saisie);
  if (!emailValide(email)) return { erreur: "Adresse mail invalide. Vérifiez la saisie." };

  const supabase = await creerClientServeur();
  const { data: profil } = await supabase.from("profils").select("role").eq("id", id).maybeSingle();
  if (!profil) return { erreur: "Membre introuvable." };
  if (profil.role !== "benevole") return { erreur: "Seule l'adresse d'un bénévole peut être corrigée ici." };

  const admin = creerClientAdmin();
  const { data: existant } = await admin.rpc("id_utilisateur_par_email", { p_email: email });
  if (existant && existant !== id) return { erreur: "Cette adresse est déjà utilisée par un autre compte." };
  const { error } = await admin.auth.admin.updateUserById(id, { email, email_confirm: true });
  if (error) return { erreur: "Correction impossible. Réessayez." };
  revalidatePath("/membres");
  return { ok: "Adresse corrigée." };
}
