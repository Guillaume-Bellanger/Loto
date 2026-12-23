/** Modes de paiement des caisses et des repas. */

export type Mode = "cb" | "especes" | "cheque" | "helloasso" | "offert";

/** Modes qui rapportent de l'argent (« offert » n'en rapporte pas). */
export type ModeEncaisse = Exclude<Mode, "offert">;
export const MODES_ENCAISSES: ModeEncaisse[] = ["cb", "especes", "cheque", "helloasso"];

export const NOM_MODE: Record<Mode, string> = {
  cb: "CB",
  especes: "Espèces",
  cheque: "Chèque",
  helloasso: "HelloAsso",
  offert: "Offert",
};

export type ParMode = Record<ModeEncaisse, number>;
export const zeroParMode = (): ParMode => ({ cb: 0, especes: 0, cheque: 0, helloasso: 0 });

/** « CB : 12 €. Espèces : 30 €. », en ne gardant que les modes utilisés. */
export function texteParMode(parMode: ParMode, offertCents = 0, euros: (c: number) => string): string {
  const morceaux = MODES_ENCAISSES.filter((m) => parMode[m] > 0).map((m) => `${NOM_MODE[m]} : ${euros(parMode[m])}`);
  if (offertCents > 0) morceaux.push(`Offert : ${euros(offertCents)}`);
  return morceaux.length ? `${morceaux.join(". ")}.` : "";
}
