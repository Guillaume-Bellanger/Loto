import { describe, expect, it } from "vitest";
import { emailValide, nettoyerCodeOtp, normaliserEmail } from "@/lib/otp";

describe("nettoyerCodeOtp", () => {
  it("garde les chiffres et coupe à 6", () => {
    expect(nettoyerCodeOtp(" 123 456 ")).toBe("123456");
    expect(nettoyerCodeOtp("12-34-56-78")).toBe("123456");
    expect(nettoyerCodeOtp("abc")).toBe("");
  });
});

describe("normaliserEmail", () => {
  it("retire les espaces et passe en minuscules", () => {
    expect(normaliserEmail("  Marie.Dupont@Exemple.FR ")).toBe("marie.dupont@exemple.fr");
  });
  it("valide une adresse simple", () => {
    expect(emailValide("a@b.fr")).toBe(true);
    expect(emailValide("pas une adresse")).toBe(false);
  });
});
