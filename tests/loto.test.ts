import { describe, expect, it } from "vitest";
import { bilanCartons, etatStockCartons, exemplairesLibres, prochainePartie, texteStockCartons, titrePartie } from "@/lib/loto";

describe("loto", () => {
  it("donne la première partie non terminée", () => {
    const parties = [
      { numero: 3, terminee: false },
      { numero: 1, terminee: true },
      { numero: 2, terminee: false },
    ];
    expect(prochainePartie(parties)?.numero).toBe(2);
    expect(prochainePartie([{ numero: 1, terminee: true }])).toBeNull();
  });
  it("titre et exemplaires libres", () => {
    expect(titrePartie({ numero: 4, nom: null })).toBe("Partie 4");
    expect(titrePartie({ numero: 4, nom: "Partie enfants" })).toBe("Partie enfants");
    expect(exemplairesLibres(2, 3)).toBe(0);
    expect(exemplairesLibres(5, 2)).toBe(3);
  });
});

describe("bilanCartons", () => {
  it("additionne cartons et recettes par mode, sans les ventes annulées", () => {
    const b = bilanCartons([
      { mode_paiement: "cb", total_cents: 2400, annulee: false, lignes_vente: [{ nb_cartons: 1 }, { nb_cartons: 6 }] },
      { mode_paiement: "especes", total_cents: 3000, annulee: false, lignes_vente: [{ nb_cartons: 12 }] },
      { mode_paiement: "cheque", total_cents: 1800, annulee: true, lignes_vente: [{ nb_cartons: 6 }] },
      { mode_paiement: "helloasso", total_cents: 1000, annulee: false, lignes_vente: [{ nb_cartons: 3 }] },
      { mode_paiement: "offert", total_cents: 400, annulee: false, lignes_vente: [{ nb_cartons: 1 }] },
    ]);
    expect(b).toEqual({
      nbVentes: 4,
      cartons: 23,
      totalCents: 6400,
      parMode: { cb: 2400, especes: 3000, cheque: 0, helloasso: 1000 },
      offertCents: 400,
    });
  });
});

describe("stock de cartons", () => {
  it("non suivi : rien à afficher", () => {
    expect(etatStockCartons(null, 12)).toBeNull();
  });
  it("reste et alerte à 10 %, au moins 10 cartons", () => {
    expect(etatStockCartons(500, 400)).toEqual({ stock: 500, sortis: 400, reste: 100, alerte: false });
    expect(etatStockCartons(500, 450)!.alerte).toBe(true);
    expect(etatStockCartons(60, 49)!.alerte).toBe(false);
    expect(etatStockCartons(60, 50)!.alerte).toBe(true);
  });
  it("phrases", () => {
    expect(texteStockCartons(etatStockCartons(100, 99)!)).toBe("Reste 1 carton sur 100");
    expect(texteStockCartons(etatStockCartons(100, 42)!)).toBe("Reste 58 cartons sur 100");
    expect(texteStockCartons(etatStockCartons(100, 103)!)).toBe("Plus de cartons en stock (103 sortis sur 100)");
  });
});
