/** Calculs du tableau de bord (fonctions pures, testées). */

export type RecompenseStat = {
  jeu: "tombola" | "loto";
  quantite: number;
  valeur_cents: number | null;
  categorie_id: string | null;
  collecte: "a_recuperer" | "recu";
  donateur_id: string | null;
  remerciement_envoye: boolean;
};

export type EnveloppeStat = { lettre: string; statut: "creee" | "imprimee" | "remise"; valeur_cents?: number | null };

export type LigneCategorie = { lettre: string; nom: string; total: number; imprimees: number; remises: number; restantes: number };

export type Statistiques = {
  recompenses: { tombola: number; loto: number; exemplaires: number; aClasser: number };
  valeurTotaleCents: number;
  valeurRemiseCents: number;
  collecte: { aRecuperer: number; recues: number };
  enveloppes: { total: number; aImprimer: number; imprimees: number; remises: number; restantes: number };
  remerciementsAFaire: number;
  parCategorie: LigneCategorie[];
};

export function calculerStatistiques(
  recompenses: RecompenseStat[],
  enveloppes: EnveloppeStat[],
  categories: { lettre: string; nom: string }[],
): Statistiques {
  const parCategorie = new Map<string, LigneCategorie>(
    categories.map((c) => [c.lettre, { lettre: c.lettre, nom: c.nom, total: 0, imprimees: 0, remises: 0, restantes: 0 }]),
  );
  const env = { total: 0, aImprimer: 0, imprimees: 0, remises: 0, restantes: 0 };
  let valeurRemiseCents = 0;
  for (const e of enveloppes) {
    env.total++;
    if (e.statut === "creee") env.aImprimer++;
    if (e.statut === "imprimee") env.imprimees++;
    if (e.statut === "remise") {
      env.remises++;
      valeurRemiseCents += e.valeur_cents ?? 0;
    } else env.restantes++;
    let ligne = parCategorie.get(e.lettre);
    if (!ligne) {
      ligne = { lettre: e.lettre, nom: e.lettre, total: 0, imprimees: 0, remises: 0, restantes: 0 };
      parCategorie.set(e.lettre, ligne);
    }
    ligne.total++;
    if (e.statut !== "creee") ligne.imprimees++;
    if (e.statut === "remise") ligne.remises++;
    else ligne.restantes++;
  }

  return {
    recompenses: {
      tombola: recompenses.filter((r) => r.jeu === "tombola").length,
      loto: recompenses.filter((r) => r.jeu === "loto").length,
      exemplaires: recompenses.reduce((n, r) => n + r.quantite, 0),
      aClasser: recompenses.filter((r) => r.categorie_id === null).length,
    },
    valeurTotaleCents: recompenses.reduce((n, r) => n + (r.valeur_cents ?? 0) * r.quantite, 0),
    valeurRemiseCents,
    collecte: {
      aRecuperer: recompenses.filter((r) => r.collecte === "a_recuperer").length,
      recues: recompenses.filter((r) => r.collecte === "recu").length,
    },
    enveloppes: env,
    remerciementsAFaire: recompenses.filter((r) => r.donateur_id && !r.remerciement_envoye).length,
    parCategorie: [...parCategorie.values()].filter((l) => l.total > 0).sort((a, b) => a.lettre.localeCompare(b.lettre)),
  };
}
