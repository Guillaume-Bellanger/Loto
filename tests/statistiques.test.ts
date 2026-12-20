import { describe, expect, it } from "vitest";
import { calculerStatistiques, type RecompenseStat } from "@/lib/statistiques";

const r = (p: Partial<RecompenseStat>): RecompenseStat => ({
  jeu: "tombola",
  quantite: 1,
  valeur_cents: null,
  categorie_id: "x",
  collecte: "recu",
  donateur_id: null,
  remerciement_envoye: false,
  ...p,
});

describe("calculerStatistiques", () => {
  it("additionne récompenses, valeurs, collecte et remerciements", () => {
    const s = calculerStatistiques(
      [
        r({ quantite: 20, valeur_cents: 1000, donateur_id: "d1" }),
        r({ jeu: "loto", valeur_cents: 5000, collecte: "a_recuperer", donateur_id: "d2", remerciement_envoye: true }),
        r({ categorie_id: null }),
      ],
      [],
      [],
    );
    expect(s.recompenses).toEqual({ tombola: 2, loto: 1, exemplaires: 22, aClasser: 1 });
    expect(s.valeurTotaleCents).toBe(25000);
    expect(s.collecte).toEqual({ aRecuperer: 1, recues: 2 });
    expect(s.remerciementsAFaire).toBe(1);
  });

  it("compte les enveloppes par statut et par catégorie", () => {
    const s = calculerStatistiques(
      [],
      [
        { lettre: "B", statut: "creee" },
        { lettre: "B", statut: "imprimee" },
        { lettre: "B", statut: "remise", valeur_cents: 1000 },
        { lettre: "J", statut: "remise", valeur_cents: 25000 },
      ],
      [
        { lettre: "A", nom: "Jouets" },
        { lettre: "B", nom: "Alimentaire" },
        { lettre: "J", nom: "Super lot" },
      ],
    );
    expect(s.valeurRemiseCents).toBe(26000);
    expect(s.enveloppes).toEqual({ total: 4, aImprimer: 1, imprimees: 1, remises: 2, restantes: 2 });
    expect(s.parCategorie).toEqual([
      { lettre: "B", nom: "Alimentaire", total: 3, imprimees: 2, remises: 1, restantes: 2 },
      { lettre: "J", nom: "Super lot", total: 1, imprimees: 1, remises: 1, restantes: 0 },
    ]);
  });
});
