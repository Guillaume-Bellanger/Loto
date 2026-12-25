"use server";

import { redirect } from "next/navigation";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/server";
import { emailValide, nettoyerCodeOtp, normaliserEmail } from "@/lib/otp";

export type EtatConnexion = {
  etape: "email" | "code";
  email: string;
  erreur?: string;
  info?: string;
};

export async function envoyerCode(_: EtatConnexion, formulaire: FormData): Promise<EtatConnexion> {
  const email = normaliserEmail(String(formulaire.get("email") ?? ""));
  if (!emailValide(email)) {
    return { etape: "email", email, erreur: "Adresse mail invalide. Vérifiez la saisie." };
  }

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });

  // Trop de demandes : on le dit. Compte inconnu : même message que le succès,
  // pour ne pas révéler quelles adresses ont accès.
  if (error?.status === 429) {
    return { etape: "email", email, erreur: "Trop de demandes. Attendez une minute puis réessayez." };
  }

  return {
    etape: "code",
    email,
    info: "Si cette adresse a accès à l'application, un code à 6 chiffres vient d'être envoyé.",
  };
}

export async function verifierCode(etat: EtatConnexion, formulaire: FormData): Promise<EtatConnexion> {
  if (formulaire.get("action") === "changer") {
    return { etape: "email", email: etat.email };
  }

  const code = nettoyerCodeOtp(String(formulaire.get("code") ?? ""));
  if (code.length !== 6) {
    return { ...etat, info: undefined, erreur: "Le code contient 6 chiffres." };
  }

  const supabase = await creerClientServeur();
  const { data: connexion, error } = await supabase.auth.verifyOtp({ email: etat.email, token: code, type: "email" });
  if (error || !connexion.user) {
    return { ...etat, info: undefined, erreur: "Code incorrect ou expiré. Vérifiez le dernier mail reçu." };
  }

  // Connexion avec le code reçu par mail : l'adresse est prouvée. La première fois, les autres sessions
  // (inscription sans code, peut-être par quelqu'un d'autre) sont fermées. Fait par le serveur seul.
  const { data: claims } = await supabase.auth.getClaims();
  const sessionId = claims?.claims?.session_id;
  const erreurMarque =
    typeof sessionId !== "string" ||
    (
      await creerClientAdmin().rpc("marquer_mail_verifie", {
        p_user_id: connexion.user.id,
        p_session_id: sessionId,
      })
    ).error;
  if (erreurMarque) {
    await supabase.auth.signOut({ scope: "local" });
    return { ...etat, info: undefined, erreur: "La connexion n'a pas pu aboutir. Réessayez dans un instant." };
  }

  redirect("/");
}

export async function seDeconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/connexion");
}
