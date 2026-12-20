import { describe, expect, it } from "vitest";
import { analyserImport, celluleCsv, lireCsv } from "@/lib/csv";
import { centimesVersEuros, eurosVersCentimes } from "@/lib/montants";

describe("lireCsv", () => {
  it("détecte le point-virgule, gère guillemets et BOM", () => {
    expect(lireCsv('\uFEFFnom;notes\r\n"Vin; rouge";"dit ""grand"""\r\n')).toEqual([
      ["nom", "notes"],
      ["Vin; rouge", 'dit "grand"'],
    ]);
  });
  it("accepte la virgule", () => {
    expect(lireCsv("nom,quantite\nVin,2\n")).toEqual([["nom", "quantite"], ["Vin", "2"]]);
  });
});

describe("analyserImport", () => {
  it("lit les colonnes attendues, quelle que soit la casse ou les accents", () => {
    const { lignes, erreurs } = analyserImport(
      "Nom;Quantité;Valeur;Donateur;Jeu;Notes\nBouteille de vin;20;12,50 €;Cave Dupont;Tombola;\nPanier;1;;;loto;à récupérer\n",
    );
    expect(erreurs).toEqual([]);
    expect(lignes).toEqual([
      { ligne: 2, nom: "Bouteille de vin", quantite: 20, valeurCents: 1250, donateur: "Cave Dupont", jeu: "tombola", notes: null },
      { ligne: 3, nom: "Panier", quantite: 1, valeurCents: null, donateur: null, jeu: "loto", notes: "à récupérer" },
    ]);
  });
  it("signale les lignes invalides avec leur numéro", () => {
    const { lignes, erreurs } = analyserImport("nom;quantite;valeur;jeu\n;1;;\nVin;deux;;\nVin;1;abc;\nVin;1;;belote\nOk;;;\n");
    expect(lignes.map((l) => l.nom)).toEqual(["Ok"]);
    expect(erreurs.map((e) => e.ligne)).toEqual([2, 3, 4, 5]);
  });
  it("exige une colonne nom", () => {
    expect(analyserImport("titre;quantite\nVin;1").erreurs[0].message).toMatch(/nom/);
  });
});

describe("montants", () => {
  it("convertit les euros saisis", () => {
    expect(eurosVersCentimes("12,5")).toBe(1250);
    expect(eurosVersCentimes("250 €")).toBe(25000);
    expect(eurosVersCentimes("")).toBeNull();
    expect(eurosVersCentimes("douze")).toBeNaN();
  });
  it("affiche en euros", () => {
    expect(centimesVersEuros(25000).replace(/\s/g, " ")).toBe("250 €");
    expect(centimesVersEuros(1250).replace(/\s/g, " ")).toBe("12,50 €");
  });
  it("échappe les cellules d'export", () => {
    expect(celluleCsv('a;b"c')).toBe('"a;b""c"');
    expect(celluleCsv(null)).toBe("");
  });
  it("neutralise les formules dans les textes exportés", () => {
    expect(celluleCsv("=HYPERLINK(\"x\")")).toBe('"\'=HYPERLINK(""x"")"');
    expect(celluleCsv("@SOMME(A1)")).toBe("'@SOMME(A1)");
    expect(celluleCsv(-12)).toBe("-12");
  });
});
