import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";

export type Role = "bureau" | "benevole";

export type Membre = {
  id: string;
  nom: string;
  role: Role;
};

/**
 * Membre connecté, ou null. Mis en cache pour la durée d'une requête.
 * Un compte sans profil actif (désactivé, invitation non terminée) est considéré comme non membre.
 */
export const lireMembre = cache(async (): Promise<Membre | null> => {
  const supabase = await creerClientServeur();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims?.sub;
  if (!id) return null;

  const { data: profil } = await supabase
    .from("profils")
    .select("id, nom, role, actif")
    .eq("id", id)
    .maybeSingle();

  if (!profil || !profil.actif) return null;
  return { id: profil.id, nom: profil.nom, role: profil.role as Role };
});

/** Exige un membre connecté, sinon renvoie vers la connexion. */
export async function exigerMembre(): Promise<Membre> {
  const membre = await lireMembre();
  if (!membre) redirect("/connexion?raison=acces");
  return membre;
}

/** Exige un membre du bureau. */
export async function exigerBureau(): Promise<Membre> {
  const membre = await exigerMembre();
  if (membre.role !== "bureau") redirect("/?raison=bureau");
  return membre;
}
