import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { supabaseUrl } from "./env";

/**
 * Client avec la clé secrète : contourne la RLS.
 * À n'utiliser que dans des actions serveur précises (invitations).
 */
export function creerClientAdmin() {
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!cle) {
    throw new Error("Variable d'environnement manquante : SUPABASE_SECRET_KEY.");
  }
  return createClient<Database>(supabaseUrl(), cle, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
