/** Bilan de l'événement : recettes par source et par mode de paiement, valeur des lots distribués. */

import { MODES_ENCAISSES, NOM_MODE, zeroParMode, type Mode, type ParMode } from "./modes";

/** Modes qui comptent dans les recettes (l'offert est suivi à part). */
export const MODES = MODES_ENCAISSES;
export { NOM_MODE };
export type { Mode };

export type EntreeBilan = {
  prixEnveloppeCents: number;
  enveloppesVendues: number | null;
  lotoHorsAppCents: number | null;
  ventes: { caisse: "cartons" | "buvette"; mode_paiement: Mode; total_cents: number; annulee: boolean }[];
  reservations: { montant_cents: number; paye: boolean; mode_paiement: Mode | null }[];
  /** Valeur (en centimes, null si inconnue) de chaque lot remis. */
  lotsTombolaRemis: (number | null)[];
  lotsLotoRemis: (number | null)[];
};

export type Source = {
  cle: "enveloppes" | "loto" | "buvette" | "repas";
  nom: string;
  totalCents: number;
  /** Ventilation par mode quand l'app la connaît. */
  parMode: ParMode | null;
  /** Part non ventilée par mode (enveloppes, loto hors app). */
  nonVentileCents: number;
  /** Valeur, au prix de vente, de ce qui a été offert (hors recettes). */
  offertCents: number;
  detail: string;
};

const zero = zeroParMode;
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function sommeVentes(ventes: EntreeBilan["ventes"], caisse: "cartons" | "buvette") {
  const parMode = zero();
  let n = 0;
  let offert = 0;
  let nOffert = 0;
  for (const v of ventes) {
    if (v.annulee || v.caisse !== caisse) continue;
    if (v.mode_paiement === "offert") {
      offert += v.total_cents;
      nOffert++;
    } else {
      parMode[v.mode_paiement] += v.total_cents;
      n++;
    }
  }
  return { parMode, n, offert, nOffert, total: MODES.reduce((s, m) => s + parMode[m], 0) };
}

function offerts(s: { nOffert: number }) {
  return s.nOffert ? `, plus ${s.nOffert} offerte${s.nOffert > 1 ? "s" : ""}` : "";
}

function valeurLots(valeurs: (number | null)[]) {
  return {
    nombre: valeurs.length,
    valeurCents: valeurs.reduce<number>((s, v) => s + (v ?? 0), 0),
    sansValeur: valeurs.filter((v) => v == null).length,
  };
}

export function calculerBilan(e: EntreeBilan) {
  const enveloppes = (e.enveloppesVendues ?? 0) * e.prixEnveloppeCents;
  const cartons = sommeVentes(e.ventes, "cartons");
  const buvette = sommeVentes(e.ventes, "buvette");
  const horsApp = e.lotoHorsAppCents ?? 0;

  const repasParMode = zero();
  let repasAEncaisser = 0;
  let nbRepasPayes = 0;
  for (const r of e.reservations) {
    if (r.paye && r.mode_paiement && r.mode_paiement !== "offert") {
      repasParMode[r.mode_paiement] += r.montant_cents;
      nbRepasPayes++;
    } else repasAEncaisser += r.montant_cents;
  }
  const repas = MODES.reduce((s, m) => s + repasParMode[m], 0);

  const sources: Source[] = [
    {
      cle: "enveloppes",
      nom: "Tombola (enveloppes)",
      totalCents: enveloppes,
      parMode: null,
      nonVentileCents: enveloppes,
      offertCents: 0,
      detail:
        e.enveloppesVendues == null
          ? "Nombre d'enveloppes vendues pas encore saisi"
          : `${pluriel(e.enveloppesVendues, "enveloppe")} vendue${e.enveloppesVendues > 1 ? "s" : ""}`,
    },
    {
      cle: "loto",
      nom: "Loto (cartons)",
      totalCents: cartons.total + horsApp,
      parMode: cartons.parMode,
      nonVentileCents: horsApp,
      offertCents: cartons.offert,
      detail: `${pluriel(cartons.n, "vente")} à la caisse${horsApp ? `, plus des recettes hors app` : ""}${offerts(cartons)}`,
    },
    {
      cle: "buvette",
      nom: "Buvette",
      totalCents: buvette.total,
      parMode: buvette.parMode,
      nonVentileCents: 0,
      offertCents: buvette.offert,
      detail: `${pluriel(buvette.n, "vente")}${offerts(buvette)}`,
    },
    {
      cle: "repas",
      nom: "Repas",
      totalCents: repas,
      parMode: repasParMode,
      nonVentileCents: 0,
      offertCents: 0,
      detail: `${pluriel(nbRepasPayes, "réservation")} payée${nbRepasPayes > 1 ? "s" : ""}`,
    },
  ];

  const parMode = zero();
  for (const s of sources) if (s.parMode) for (const m of MODES) parMode[m] += s.parMode[m];

  const tombola = valeurLots(e.lotsTombolaRemis);
  const loto = valeurLots(e.lotsLotoRemis);

  return {
    sources,
    totalCents: sources.reduce((s, x) => s + x.totalCents, 0),
    parMode,
    nonVentileCents: sources.reduce((s, x) => s + x.nonVentileCents, 0),
    offertCents: sources.reduce((s, x) => s + x.offertCents, 0),
    repasAEncaisserCents: repasAEncaisser,
    lots: { tombola, loto, valeurCents: tombola.valeurCents + loto.valeurCents, nombre: tombola.nombre + loto.nombre },
  };
}

export type Bilan = ReturnType<typeof calculerBilan>;
