import { eurosVersCentimes } from "./montants";
import { normaliserTexte } from "./texte";

/** Découpe un CSV (séparateur ; ou , détecté, guillemets, BOM, fins de ligne Windows). */
export function lireCsv(texte: string): string[][] {
  const contenu = texte.replace(/^\uFEFF/, "");
  const premiereLigne = contenu.split(/\r?\n/, 1)[0] ?? "";
  const separateur = (premiereLigne.match(/;/g)?.length ?? 0) >= (premiereLigne.match(/,/g)?.length ?? 0) ? ";" : ",";

  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = "";
  let entreGuillemets = false;

  for (let i = 0; i < contenu.length; i++) {
    const c = contenu[i];
    if (entreGuillemets) {
      if (c === '"' && contenu[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') {
        entreGuillemets = false;
      } else {
        champ += c;
      }
    } else if (c === '"') {
      entreGuillemets = true;
    } else if (c === separateur) {
      ligne.push(champ);
      champ = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && contenu[i + 1] === "\n") i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = "";
    } else {
      champ += c;
    }
  }
  if (champ !== "" || ligne.length > 0) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  return lignes.filter((l) => l.some((v) => v.trim() !== ""));
}

export type LigneImport = {
  ligne: number;
  nom: string;
  quantite: number;
  valeurCents: number | null;
  donateur: string | null;
  jeu: "tombola" | "loto";
  notes: string | null;
};

export type ErreurImport = { ligne: number; message: string };

const COLONNES: Record<string, keyof Omit<LigneImport, "ligne">> = {
  nom: "nom",
  recompense: "nom",
  lot: "nom",
  quantite: "quantite",
  qte: "quantite",
  nombre: "quantite",
  valeur: "valeurCents",
  prix: "valeurCents",
  donateur: "donateur",
  jeu: "jeu",
  notes: "notes",
  note: "notes",
  remarques: "notes",
};

/** Transforme le CSV en lignes de récompenses. Colonnes : nom, quantité, valeur, donateur, jeu, notes. */
export function analyserImport(texte: string): { lignes: LigneImport[]; erreurs: ErreurImport[] } {
  const tableau = lireCsv(texte);
  const erreurs: ErreurImport[] = [];
  if (tableau.length === 0) return { lignes: [], erreurs: [{ ligne: 1, message: "Le fichier est vide." }] };

  const entetes = tableau[0].map((e) => COLONNES[normaliserTexte(e).replace(/\s/g, "")]);
  if (!entetes.includes("nom")) {
    return { lignes: [], erreurs: [{ ligne: 1, message: "Colonne « nom » introuvable sur la première ligne." }] };
  }

  const lignes: LigneImport[] = [];
  tableau.slice(1).forEach((cellules, index) => {
    const numero = index + 2;
    const val = (cle: keyof Omit<LigneImport, "ligne">) => {
      const i = entetes.indexOf(cle);
      return i >= 0 ? (cellules[i] ?? "").trim() : "";
    };

    const nom = val("nom");
    if (!nom) {
      erreurs.push({ ligne: numero, message: "Nom manquant." });
      return;
    }

    const quantiteTexte = val("quantite");
    const quantite = quantiteTexte === "" ? 1 : Number(quantiteTexte);
    if (!Number.isInteger(quantite) || quantite < 1 || quantite > 1000) {
      erreurs.push({ ligne: numero, message: `Quantité invalide : « ${quantiteTexte} ».` });
      return;
    }

    const valeurTexte = val("valeurCents");
    const valeurCents = eurosVersCentimes(valeurTexte);
    if (Number.isNaN(valeurCents)) {
      erreurs.push({ ligne: numero, message: `Valeur invalide : « ${valeurTexte} ».` });
      return;
    }

    const jeuTexte = normaliserTexte(val("jeu"));
    if (jeuTexte && !["loto", "tombola", "loterie"].includes(jeuTexte)) {
      erreurs.push({ ligne: numero, message: `Jeu inconnu : « ${val("jeu")} » (tombola ou loto).` });
      return;
    }

    lignes.push({
      ligne: numero,
      nom: nom.slice(0, 160),
      quantite,
      valeurCents,
      donateur: val("donateur") || null,
      jeu: jeuTexte === "loto" ? "loto" : "tombola",
      notes: val("notes") || null,
    });
  });

  return { lignes, erreurs };
}

/**
 * Échappe une valeur pour un export CSV (séparateur ;, lisible par Excel en français).
 * Un texte qui commence par = + - @ est préfixé d'une apostrophe pour qu'un tableur
 * ne l'exécute pas comme une formule (les nombres restent des nombres).
 */
export function celluleCsv(valeur: string | number | null | undefined): string {
  let s = valeur == null ? "" : String(valeur);
  if (typeof valeur === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
