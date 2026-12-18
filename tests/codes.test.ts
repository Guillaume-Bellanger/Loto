import { describe, expect, it } from "vitest";
import { ALPHABET_SUFFIXE, codeValide, etapeSaisie, formaterSaisie, normaliserCode } from "@/lib/codes";

describe("codes d'enveloppe", () => {
  it("l'alphabet du suffixe exclut les caractères ambigus", () => {
    for (const c of ["O", "I", "L", "0", "1"]) expect(ALPHABET_SUFFIXE).not.toContain(c);
    expect(ALPHABET_SUFFIXE).toHaveLength(23);
  });

  it("valide le format", () => {
    expect(codeValide("B12-KXP")).toBe(true);
    expect(codeValide("J1-ABC")).toBe(true);
    expect(codeValide("B12-KOP")).toBe(false);
    expect(codeValide("B12KXP")).toBe(false);
    expect(codeValide("12-KXP")).toBe(false);
  });

  it("normalise une saisie libre", () => {
    expect(normaliserCode("b12kxp")).toBe("B12-KXP");
    expect(normaliserCode(" b 12 - kxp ")).toBe("B12-KXP");
    expect(normaliserCode("B12-KXP")).toBe("B12-KXP");
  });

  it("met en forme pendant la frappe", () => {
    expect(formaterSaisie("b")).toBe("B");
    expect(formaterSaisie("b1")).toBe("B1");
    expect(formaterSaisie("b12k")).toBe("B12-K");
    expect(formaterSaisie("b12kxp")).toBe("B12-KXP");
    expect(formaterSaisie("b12kxpz")).toBe("B12-KXP");
    expect(formaterSaisie("1b2")).toBe("B2");
    expect(formaterSaisie("bk")).toBe("B");
  });

  it("indique l'étape de saisie", () => {
    expect(etapeSaisie("")).toBe("lettre");
    expect(etapeSaisie("B")).toBe("chiffres");
    expect(etapeSaisie("B12")).toBe("chiffres");
    expect(etapeSaisie("B12-K")).toBe("suffixe");
    expect(etapeSaisie("B12-KXP")).toBe("complet");
  });
});
