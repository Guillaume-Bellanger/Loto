import { describe, expect, it } from "vitest";
import { calculerBilan, type EntreeBilan } from "@/lib/bilan";

const base: EntreeBilan = {
  prixEnveloppeCents: 200,
  enveloppesVendues: null,
  lotoHorsAppCents: null,
  ventes: [],
  reservations: [],
  lotsTombolaRemis: [],
  lotsLotoRemis: [],
};

describe("bilan", () => {
  it("vide : tout à zéro, enveloppes signalées comme non saisies", () => {
    const b = calculerBilan(base);
    expect(b.totalCents).toBe(0);
    expect(b.sources[0].detail).toBe("Nombre d'enveloppes vendues pas encore saisi");
  });

  it("additionne les sources, sans les ventes annulées", () => {
    const b = calculerBilan({
      ...base,
      enveloppesVendues: 150,
      lotoHorsAppCents: 5000,
      ventes: [
        { caisse: "cartons", mode_paiement: "cb", total_cents: 2400, annulee: false },
        { caisse: "cartons", mode_paiement: "especes", total_cents: 1000, annulee: false },
        { caisse: "cartons", mode_paiement: "cheque", total_cents: 1800, annulee: true },
        { caisse: "buvette", mode_paiement: "especes", total_cents: 350, annulee: false },
      ],
      reservations: [
        { montant_cents: 4600, paye: true, mode_paiement: "cheque" },
        { montant_cents: 3000, paye: false, mode_paiement: null },
      ],
    });
    const parCle = Object.fromEntries(b.sources.map((s) => [s.cle, s.totalCents]));
    expect(parCle).toEqual({ enveloppes: 30000, loto: 8400, buvette: 350, repas: 4600 });
    expect(b.totalCents).toBe(30000 + 8400 + 350 + 4600);
    expect(b.parMode).toEqual({ cb: 2400, especes: 1350, cheque: 4600 });
    expect(b.nonVentileCents).toBe(30000 + 5000);
    // Total = ventilé + non ventilé
    expect(b.parMode.cb + b.parMode.especes + b.parMode.cheque + b.nonVentileCents).toBe(b.totalCents);
    expect(b.repasAEncaisserCents).toBe(3000);
    expect(b.sources[0].detail).toBe("150 enveloppes vendues");
    expect(b.sources[1].detail).toBe("2 ventes à la caisse, plus des recettes hors app");
  });

  it("valeur des lots distribués, en comptant les lots sans valeur", () => {
    const b = calculerBilan({ ...base, lotsTombolaRemis: [1200, null, 900], lotsLotoRemis: [8000] });
    expect(b.lots).toEqual({
      tombola: { nombre: 3, valeurCents: 2100, sansValeur: 1 },
      loto: { nombre: 1, valeurCents: 8000, sansValeur: 0 },
      valeurCents: 10100,
      nombre: 4,
    });
  });
});
