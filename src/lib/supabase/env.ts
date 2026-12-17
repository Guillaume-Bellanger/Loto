function requis(nom: string, valeur: string | undefined): string {
  if (!valeur) {
    throw new Error(`Variable d'environnement manquante : ${nom}. Voir .env.example.`);
  }
  return valeur;
}

// Les variables NEXT_PUBLIC_ doivent être lues littéralement pour être injectées côté client.
export const supabaseUrl = () =>
  requis("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseCleePublique = () =>
  requis("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
