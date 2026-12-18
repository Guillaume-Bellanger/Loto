import { describe, expect, it } from "vitest";
import { bilanCartons, exemplairesLibres, prochainePartie, titrePartie } from "@/lib/loto";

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
    ]);
    expect(b).toEqual({ nbVentes: 2, cartons: 19, totalCents: 5400, parMode: { cb: 2400, especes: 3000, cheque: 0 } });
  });
});
