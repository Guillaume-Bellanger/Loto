/**
 * Lit toutes les lignes d'une requête Supabase par pages de 1000
 * (limite par défaut de l'API), pour les listes qui peuvent dépasser ce nombre.
 */
export async function lireTout<T>(
  page: (debut: number, fin: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  taille = 1000,
): Promise<T[]> {
  const resultat: T[] = [];
  for (let debut = 0; ; debut += taille) {
    const { data, error } = await page(debut, debut + taille - 1);
    if (error) throw error;
    resultat.push(...(data ?? []));
    if (!data || data.length < taille) return resultat;
  }
}
