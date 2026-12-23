import { describe, expect, it } from "vitest";
import { construireJournal, type RepasJournal, type VenteJournal } from "@/lib/journal";

const vente = (v: Partial<VenteJournal>): VenteJournal => ({
  id: "v",
  caisse: "buvette",
  mode_paiement: "especes",
  total_cents: 200,
  vendu_le: "2027-03-14T10:08:00Z",
  cree_par_nom: "Sam",
  annulee: false,
  annulee_le: null,
  annulateur: null,
  lignes_vente: [{ libelle: "Coca", quantite: 1 }],
  ...v,
});

const repas: RepasJournal[] = [
  { id: "r1", nom: "Famille Martin", couverts: 4, montant_cents: 5000, paye: true, mode_paiement: "cb", paye_le: "2027-03-14T10:09:00Z", paye_par_nom: "Lison" },
  { id: "r2", nom: "Dupont", couverts: 1, montant_cents: 1500, paye: false, mode_paiement: null, paye_le: null, paye_par_nom: null },
];

describe("journal", () => {
  const ventes = [
    vente({ id: "v2", caisse: "cartons", mode_paiement: "cb", total_cents: 1000, vendu_le: "2027-03-14T10:10:00Z", lignes_vente: [{ libelle: "3 cartons", quantite: 2 }] }),
    vente({ id: "v1" }),
    vente({ id: "v3", mode_paiement: "offert", total_cents: 150, vendu_le: "2027-03-14T10:12:00Z" }),
    vente({ id: "v4", total_cents: 300, vendu_le: "2027-03-14T10:15:00Z", annulee: true, annulateur: { nom: "Camille" } }),
  ];

  it("met tout dans l'ordre chronologique, repas payés compris", () => {
    const j = construireJournal(ventes, repas);
    expect(j.entrees.map((e) => e.id)).toEqual(["v1", "r1", "v2", "v3", "v4"]);
    expect(j.entrees[2].description).toBe("2 × 3 cartons");
    expect(j.entrees[1].description).toBe("Famille Martin, 4 couverts");
    expect(j.entrees[4].annulation).toBe("Camille");
  });

  it("totaux sans les annulées, l'offert à part", () => {
    const j = construireJournal(ventes, repas);
    expect(j.nb).toBe(4);
    expect(j.nbAnnulees).toBe(1);
    expect(j.totalCents).toBe(200 + 5000 + 1000);
    expect(j.parMode).toEqual({ cb: 6000, especes: 200, cheque: 0, helloasso: 0 });
    expect(j.offertCents).toBe(150);
  });

  it("filtre par source et par mode", () => {
    expect(construireJournal(ventes, repas, { source: "buvette" }).entrees.map((e) => e.id)).toEqual(["v1", "v3", "v4"]);
    expect(construireJournal(ventes, repas, { mode: "cb" }).entrees.map((e) => e.id)).toEqual(["r1", "v2"]);
    expect(construireJournal(ventes, repas, { source: "buvette", mode: "offert" }).totalCents).toBe(0);
  });
});
