"use server";

import { redirect } from "next/navigation";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/server";
import { emailValide, normaliserEmail } from "@/lib/otp";

export type EtatInvitation = { erreur?: string; nom?: string; email?: string };

export async function accepterInvitation(
  token: string,
  _: EtatInvitation,
  formulaire: FormData,
): Promise<EtatInvitation> {
  const nom = String(formulaire.get("nom") ?? "").trim();
  const email = normaliserEmail(String(formulaire.get("email") ?? ""));
  const saisie = { nom, email };

  if (nom.length < 1 || nom.length > 80) {
    return { ...saisie, erreur: "Indiquez votre prénom et votre nom (80 caractères au plus)." };
  }
  if (!emailValide(email)) {
    return { ...saisie, erreur: "Adresse mail invalide. Vérifiez la saisie." };
  }

  const admin = creerClientAdmin();

  const { data: invitation } = await admin.rpc("verifier_invitation", { p_token: token });
  if (!invitation || invitation.length === 0) {
    return { ...saisie, erreur: "Ce lien d'invitation n'est plus valable. Demandez-en un nouveau au bureau." };
  }

  // Compte existant ou nouveau compte (mail considéré comme confirmé : les connexions suivantes se feront par code).
  let userId: string | null = null;
  let compteCree = false;
  const { data: existant } = await admin.rpc("id_utilisateur_par_email", { p_email: email });
  if (existant) {
    userId = existant as string;
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) {
      return { ...saisie, erreur: "Impossible de créer le compte. Réessayez dans un instant." };
    }
    userId = data.user.id;
    compteCree = true;
  }

  const { error: erreurAcceptation } = await admin.rpc("accepter_invitation", {
    p_token: token,
    p_user_id: userId,
    p_nom: nom,
  });
  if (erreurAcceptation) {
    if (compteCree) await admin.auth.admin.deleteUser(userId);
    return { ...saisie, erreur: erreurAcceptation.message };
  }

  const supabase = await creerClientServeur();

  // Compte tout juste créé par ce lien : la personne est connectée tout de suite, sans attendre de code.
  // Un compte qui existait déjà doit prouver qu'il possède l'adresse : il reçoit un code par mail.
  if (compteCree) {
    const { data: lien } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    const jeton = lien?.properties?.hashed_token;
    if (jeton) {
      const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: jeton });
      if (!error) redirect("/?bienvenue=1");
    }
  }

  await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  redirect(`/connexion?email=${encodeURIComponent(email)}`);
}
