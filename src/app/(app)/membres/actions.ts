"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { exigerBureau } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";

export type EtatNouvelleInvitation = { lien?: string; role?: string; erreur?: string };

async function urlSite(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const hote = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${hote}`;
}

export async function creerInvitation(
  _: EtatNouvelleInvitation,
  formulaire: FormData,
): Promise<EtatNouvelleInvitation> {
  await exigerBureau();
  const role = formulaire.get("role") === "bureau" ? "bureau" : "benevole";
  const note = String(formulaire.get("note") ?? "").slice(0, 120);

  const supabase = await creerClientServeur();
  const { data: token, error } = await supabase.rpc("creer_invitation", {
    p_role: role,
    p_note: note,
    p_jours: 7,
  });
  if (error || !token) return { erreur: "Impossible de créer l'invitation. Réessayez." };

  revalidatePath("/membres");
  return { lien: `${await urlSite()}/invitation/${token}`, role };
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
