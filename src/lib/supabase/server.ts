import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./types";
import { supabaseCleePublique, supabaseUrl } from "./env";

/** Client Supabase lié à la session de l'utilisateur (RLS appliquée). */
export async function creerClientServeur() {
  const magasin = await cookies();
  return createServerClient<Database>(supabaseUrl(), supabaseCleePublique(), {
    cookies: {
      getAll: () => magasin.getAll(),
      setAll(aEcrire) {
        try {
          aEcrire.forEach(({ name, value, options }) => magasin.set(name, value, options));
        } catch {
          // Appelé depuis un Server Component : le proxy rafraîchit déjà la session.
        }
      },
    },
  });
}
