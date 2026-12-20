import { normaliserTexte } from "./texte";

export type CategorieAvecMots = {
  id: string;
  lettre: string;
  nom: string;
  priorite: number;
  super_lot: boolean;
  mots: string[];
};

export type ResultatCategorie =
  | { categorieId: string; raison: "super_lot" }
  | { categorieId: string; raison: "mot_cle"; mot: string }
  | { categorieId: null; raison: "a_classer" };

function echapper(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Un mot-clé correspond s'il apparaît en mots entiers dans le nom,
 * chaque mot pouvant prendre un s ou un x (pluriel). « vin » trouve « vins »
 * mais pas « vinyle », « soin » ne trouve pas « besoin ».
 */
export function motCleCorrespond(nomNormalise: string, motCle: string): boolean {
  const mots = normaliserTexte(motCle).split(" ").filter(Boolean);
  if (mots.length === 0) return false;
  const motif = mots.map((m) => `${echapper(m)}(?:s|x)?`).join(" ");
  return new RegExp(`(?:^|[^a-z0-9])${motif}(?=$|[^a-z0-9])`).test(nomNormalise);
}

/**
 * Catégorie automatique d'une récompense.
 * 1. Valeur supérieure ou égale au seuil : Super lot.
 * 2. Sinon, premier mot-clé trouvé, en suivant la priorité des catégories.
 * 3. Sinon : À classer.
 */
export function categoriser(
  nom: string,
  valeurCents: number | null | undefined,
  seuilSuperLotCents: number,
  categories: CategorieAvecMots[],
): ResultatCategorie {
  const superLot = categories.find((c) => c.super_lot);
  if (superLot && valeurCents != null && valeurCents >= seuilSuperLotCents) {
    return { categorieId: superLot.id, raison: "super_lot" };
  }

  const nomNormalise = normaliserTexte(nom);
  const ordonnees = categories
    .filter((c) => !c.super_lot)
    .toSorted((a, b) => a.priorite - b.priorite || a.lettre.localeCompare(b.lettre));

  for (const categorie of ordonnees) {
    const mot = categorie.mots.find((m) => motCleCorrespond(nomNormalise, m));
    if (mot) return { categorieId: categorie.id, raison: "mot_cle", mot };
  }
  return { categorieId: null, raison: "a_classer" };
}

/**
 * Catégorie à enregistrer : celle choisie à la main si elle est forcée,
 * sinon la catégorie automatique.
 */
export function categorieFinale(
  saisie: { nom: string; valeurCents: number | null; categorieForcee: string | null },
  seuilSuperLotCents: number,
  categories: CategorieAvecMots[],
): { categorieId: string | null; forcee: boolean } {
  if (saisie.categorieForcee) {
    return { categorieId: saisie.categorieForcee, forcee: true };
  }
  return { categorieId: categoriser(saisie.nom, saisie.valeurCents, seuilSuperLotCents, categories).categorieId, forcee: false };
}
