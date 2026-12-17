import { describe, expect, it } from "vitest";
import { categoriser, categorieFinale, motCleCorrespond, type CategorieAvecMots } from "@/lib/categorisation";
import { normaliserTexte } from "@/lib/texte";

// Catégories et mots-clés par défaut (annexe du cahier des charges).
const CATEGORIES: CategorieAvecMots[] = [
  { id: "F", lettre: "F", nom: "Bon d'achat", priorite: 1, super_lot: false, mots: ["bon d'achat", "carte cadeau", "bon cadeau"] },
  { id: "G", lettre: "G", nom: "Expérience / sortie", priorite: 2, super_lot: false, mots: ["restaurant", "cinéma", "billet", "entrée", "séjour", "week-end", "parc"] },
  { id: "D", lettre: "D", nom: "Beauté / bien-être", priorite: 3, super_lot: false, mots: ["massage", "spa", "parfum", "coffret beauté", "soin"] },
  { id: "B", lettre: "B", nom: "Alimentaire", priorite: 4, super_lot: false, mots: ["champagne", "vin", "bouteille", "chocolat", "panier garni", "foie gras"] },
  { id: "I", lettre: "I", nom: "High-tech", priorite: 5, super_lot: false, mots: ["tablette", "enceinte", "casque", "écouteurs", "téléphone", "montre", "télé", "console"] },
  { id: "H", lettre: "H", nom: "Électroménager", priorite: 6, super_lot: false, mots: ["robot", "cafetière", "machine", "aspirateur", "grille-pain", "blender", "friteuse"] },
  { id: "A", lettre: "A", nom: "Jouets", priorite: 7, super_lot: false, mots: ["jouet", "peluche", "lego", "jeu de société", "puzzle", "poupée"] },
  { id: "E", lettre: "E", nom: "Sport", priorite: 8, super_lot: false, mots: ["ballon", "maillot", "raquette", "vélo"] },
  { id: "C", lettre: "C", nom: "Maison / déco", priorite: 9, super_lot: false, mots: ["plaid", "bougie", "cadre", "vase", "coussin", "lampe"] },
  { id: "J", lettre: "J", nom: "Super lot", priorite: 0, super_lot: true, mots: [] },
];
const SEUIL = 10000;
const cat = (nom: string, valeur: number | null = null) => categoriser(nom, valeur, SEUIL, CATEGORIES).categorieId;

describe("normaliserTexte", () => {
  it("retire accents, majuscules, tirets et unifie les apostrophes", () => {
    expect(normaliserTexte("Bon D’Achat Électroménager")).toBe("bon d'achat electromenager");
    expect(normaliserTexte("Week-end  à  Paris !")).toBe("week end a paris");
    expect(normaliserTexte("Cœur")).toBe("coeur");
  });
});

describe("catégorisation", () => {
  it("trouve un mot-clé", () => {
    expect(cat("Bouteille de Bordeaux")).toBe("B");
    expect(cat("Peluche lapin")).toBe("A");
    expect(cat("Lampe de chevet")).toBe("C");
  });

  it("ignore les accents et les majuscules", () => {
    expect(cat("CINEMA pour 2")).toBe("G");
    expect(cat("Séance de SOIN visage")).toBe("D");
    expect(cat("Ecouteurs sans fil")).toBe("I");
    expect(cat("Poupee")).toBe("A");
  });

  it("accepte le pluriel et les tirets ou espaces", () => {
    expect(cat("2 bouteilles de cidre")).toBe("B");
    expect(cat("Jeux de société")).toBe("A");
    expect(cat("Week end en Normandie")).toBe("G");
    expect(cat("Grille pain inox")).toBe("H");
  });

  it("ne confond pas un mot avec un morceau d'un autre mot", () => {
    expect(cat("Disque vinyle")).toBeNull();
    expect(cat("Kit de première nécessité, besoin")).toBeNull();
    expect(cat("Tableau encadré")).toBeNull();
  });

  it("respecte la priorité : bon d'achat avant restaurant", () => {
    expect(cat("Bon d'achat restaurant La Table")).toBe("F");
    expect(cat("Carte cadeau parfumerie")).toBe("F");
    expect(cat("Massage et bouteille de champagne")).toBe("D");
  });

  it("passe en Super lot à partir du seuil", () => {
    expect(categoriser("Week-end spa", 25000, SEUIL, CATEGORIES)).toEqual({ categorieId: "J", raison: "super_lot" });
    expect(cat("Bouteille", 10000)).toBe("J");
    expect(cat("Bouteille", 9999)).toBe("B");
    expect(cat("Objet sans mot-clé", 15000)).toBe("J");
  });

  it("renvoie À classer sans correspondance", () => {
    expect(categoriser("Objet mystère", 2000, SEUIL, CATEGORIES)).toEqual({ categorieId: null, raison: "a_classer" });
  });

  it("garde la catégorie forcée à la main", () => {
    expect(categorieFinale({ nom: "Bouteille", valeurCents: 50000, categorieForcee: "C" }, SEUIL, CATEGORIES)).toEqual({
      categorieId: "C",
      forcee: true,
    });
    expect(categorieFinale({ nom: "Bouteille", valeurCents: 500, categorieForcee: null }, SEUIL, CATEGORIES)).toEqual({
      categorieId: "B",
      forcee: false,
    });
  });

  it("motCleCorrespond gère les mots composés", () => {
    expect(motCleCorrespond(normaliserTexte("Un panier garni du terroir"), "panier garni")).toBe(true);
    expect(motCleCorrespond(normaliserTexte("Un panier de fruits garni"), "panier garni")).toBe(false);
  });
});
