"use server";

import { revalidatePath } from "next/cache";
import { exigerBureau } from "@/lib/auth";
import { emailValide, normaliserEmail } from "@/lib/otp";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/server";
import { urlSite } from "@/lib/url-site";

export type EtatNouvelleInvitation = { lien?: string; role?: string; equipe?: boolean; erreur?: string };

/**
 * Durée par défaut d'un lien d'équipe. La base l'aligne sur le lendemain de l'événement en cours
 * quand sa date est renseignée.
 */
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
  if (error?.message.includes("code reçu par mail")) {
    return { erreur: "Pas encore : cette personne doit d'abord se connecter une fois avec le code reçu par mail, pour prouver son adresse." };
  }
  return error ? { erreur: error.message } : {};
}

/**
 * Corrige l'adresse mail d'un bénévole mal tapée à l'inscription.
 * Seulement pour un compte qui n'a jamais reçu de code (adresse non prouvée) et qui n'a jamais été
 * au bureau : on ne peut pas détourner le compte de quelqu'un dont l'adresse est bonne.
 * Les sessions ouvertes sont fermées : la personne se reconnecte avec un code envoyé à la bonne adresse.
 */
export async function corrigerEmail(id: string, saisie: string): Promise<{ erreur?: string; ok?: string }> {
  const moi = await exigerBureau();
  if (id === moi.id) return { erreur: "Vous ne pouvez pas modifier votre propre accès." };
  const email = normaliserEmail(saisie);
  if (!emailValide(email)) return { erreur: "Adresse mail invalide. Vérifiez la saisie." };

  const supabase = await creerClientServeur();
  const { data: profil } = await supabase
    .from("profils")
    .select("role, a_ete_bureau, mail_verifie_le")
    .eq("id", id)
    .maybeSingle();
  if (!profil) return { erreur: "Membre introuvable." };
  if (profil.role !== "benevole" || profil.a_ete_bureau) {
    return { erreur: "Seule l'adresse d'un bénévole peut être corrigée ici." };
  }
  if (profil.mail_verifie_le) {
    return { erreur: "Cette adresse a déjà reçu un code de connexion : elle est bonne et ne peut pas être changée ici." };
  }

  const admin = creerClientAdmin();
  const { data: existant } = await admin.rpc("id_utilisateur_par_email", { p_email: email });
  if (existant && existant !== id) return { erreur: "Cette adresse est déjà utilisée par un autre compte." };
  // Sessions fermées avant le changement (on s'arrête si c'est impossible), puis de nouveau après.
  const avant = await admin.rpc("fermer_sessions", { p_user_id: id });
  if (avant.error) return { erreur: "Correction impossible. Réessayez." };
  const { error } = await admin.auth.admin.updateUserById(id, { email, email_confirm: true });
  if (error) return { erreur: "Correction impossible. Réessayez." };
  const apres = await admin.rpc("fermer_sessions", { p_user_id: id });
  if (apres.error) {
    return { erreur: "Adresse corrigée, mais la déconnexion de la personne a échoué. Cliquez de nouveau sur Enregistrer." };
  }
  revalidatePath("/membres");
  return { ok: "Adresse corrigée. La personne se reconnecte avec le code reçu à cette adresse." };
}
