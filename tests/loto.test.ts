import { describe, expect, it } from "vitest";
import { exemplairesLibres, prochainePartie, titrePartie } from "@/lib/loto";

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
