export const CATEGORIES_PRODUIT = ["boissons", "sale", "sucre", "repas"] as const;
export type CategorieProduit = (typeof CATEGORIES_PRODUIT)[number];

export const NOM_CATEGORIE_PRODUIT: Record<CategorieProduit, string> = {
  boissons: "Boissons",
  sale: "Salé",
  sucre: "Sucré",
  repas: "Repas",
};

/** Couleur de bordure et de pastille par catégorie (classes Tailwind écrites en entier). */
export const COULEUR_CATEGORIE: Record<CategorieProduit, { bord: string; fond: string }> = {
  boissons: { bord: "border-boissons", fond: "bg-boissons" },
  sale: { bord: "border-sale", fond: "bg-sale" },
  sucre: { bord: "border-sucre", fond: "bg-sucre" },
  repas: { bord: "border-repas", fond: "bg-repas" },
};

export type ProduitStock = {
  stock: number | null;
  seuil_alerte: number | null;
  stock_prevu: number | null;
};

/** Stock au seuil d'alerte ou en dessous. */
export function enAlerte(p: ProduitStock) {
  return p.stock != null && p.seuil_alerte != null && p.stock <= p.seuil_alerte;
}

/**
 * Quantité à acheter, ou null si le produit n'est pas à racheter.
 * Un produit est à racheter quand son stock atteint le seuil d'alerte ; sans seuil, dès qu'il est sous le stock prévu.
 * On propose d'en racheter jusqu'au stock prévu (sans stock prévu : « à racheter », quantité 0 = à décider).
 * Un produit sans stock suivi mais avec un stock prévu compte comme vide (courses avant la fête).
 */
export function aAcheter(p: ProduitStock): number | null {
  if (p.stock == null && p.stock_prevu == null) return null;
  const stock = p.stock ?? 0;
  const declenche = p.seuil_alerte != null ? stock <= p.seuil_alerte : p.stock_prevu != null && stock < p.stock_prevu;
  if (!declenche) return null;
  return p.stock_prevu != null ? Math.max(p.stock_prevu - stock, 0) : 0;
}

/** Liste de courses : les produits à racheter, avec la quantité conseillée. */
export function listeCourses<T extends ProduitStock & { nom: string }>(produits: T[]) {
  return produits
    .map((p) => ({ produit: p, quantite: aAcheter(p) }))
    .filter((l): l is { produit: T; quantite: number } => l.quantite != null)
    .toSorted((a, b) => a.produit.nom.localeCompare(b.produit.nom, "fr"));
}
