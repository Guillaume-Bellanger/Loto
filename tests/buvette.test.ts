import { describe, expect, it } from "vitest";
import { aAcheter, enAlerte, listeCourses } from "@/lib/buvette";

const p = (stock: number | null, seuil_alerte: number | null, stock_prevu: number | null) => ({ stock, seuil_alerte, stock_prevu });

describe("stock de la buvette", () => {
  it("alerte au seuil ou en dessous, jamais sans stock suivi", () => {
    expect(enAlerte(p(6, 6, 48))).toBe(true);
    expect(enAlerte(p(-2, 6, null))).toBe(true);
    expect(enAlerte(p(7, 6, 48))).toBe(false);
    expect(enAlerte(p(null, 6, 48))).toBe(false);
    expect(enAlerte(p(0, null, 48))).toBe(false);
  });

  it("propose de racheter jusqu'au stock prévu quand le seuil est atteint", () => {
    expect(aAcheter(p(5, 6, 48))).toBe(43);
    expect(aAcheter(p(-3, 6, 48))).toBe(51);
    expect(aAcheter(p(10, 6, 48))).toBeNull();
  });

  it("sans seuil, rachète dès qu'on est sous le stock prévu", () => {
    expect(aAcheter(p(30, null, 48))).toBe(18);
    expect(aAcheter(p(48, null, 48))).toBeNull();
  });

  it("sans stock prévu : à racheter, quantité à décider (0)", () => {
    expect(aAcheter(p(2, 5, null))).toBe(0);
    expect(aAcheter(p(9, 5, null))).toBeNull();
  });

  it("courses avant la fête : stock non suivi mais prévu = tout acheter", () => {
    expect(aAcheter(p(null, null, 24))).toBe(24);
    expect(aAcheter(p(null, 5, null))).toBeNull();
  });

  it("liste triée par nom, sans les produits à ne pas racheter", () => {
    const liste = listeCourses([
      { nom: "Eau", ...p(2, 5, 24) },
      { nom: "Café", ...p(100, 10, 200) },
      { nom: "Bière", ...p(null, null, 48) },
    ]);
    expect(liste.map((l) => [l.produit.nom, l.quantite])).toEqual([
      ["Bière", 48],
      ["Eau", 22],
    ]);
  });
});
