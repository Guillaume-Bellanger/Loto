"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { analyserImport, type ErreurImport, type LigneImport } from "@/lib/csv";
import { centimesVersEuros } from "@/lib/montants";
import { importerRecompenses } from "./actions";

export function Import() {
  const [lignes, setLignes] = useState<LigneImport[]>([]);
  const [erreurs, setErreurs] = useState<ErreurImport[]>([]);
  const [resultat, setResultat] = useState<{ erreur?: string; importees?: number; donateursCrees?: number }>();
  const [enCours, demarrer] = useTransition();

  async function lire(fichier: File | undefined) {
    setResultat(undefined);
    if (!fichier) return;
    const texte = await fichier.text();
    const r = analyserImport(texte);
    setLignes(r.lignes);
    setErreurs(r.erreurs);
  }

  const total = lignes.reduce((n, l) => n + l.quantite, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-bouton bg-papier p-4">
        <p>
          Fichier CSV (export Excel ou LibreOffice, séparateur point-virgule ou virgule). Première ligne : les titres des colonnes{" "}
          <strong>nom, quantité, valeur, donateur, jeu, notes</strong>. Seul le nom est obligatoire. Jeu : tombola (par défaut) ou loto.
        </p>
      </div>

      <label className="bouton bouton-secondaire cursor-pointer">
        Choisir le fichier
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => lire(e.target.files?.[0])} />
      </label>

      {erreurs.length > 0 && (
        <div role="alert" className="flex flex-col gap-1 rounded-bouton bg-alerte-fond p-3 text-alerte">
          <p className="font-bold">{erreurs.length} ligne(s) ignorée(s) :</p>
          <ul>
            {erreurs.map((e) => (
              <li key={e.ligne}>
                Ligne {e.ligne} : {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {lignes.length > 0 && !resultat?.importees && (
        <>
          <p className="font-bold">
            {lignes.length} récompense(s) prête(s), {total} exemplaire(s) au total.
          </p>
          <div className="overflow-x-auto rounded-bouton bg-papier">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-trait">
                  <th className="p-2">Nom</th>
                  <th className="p-2">Qté</th>
                  <th className="p-2">Valeur</th>
                  <th className="p-2">Jeu</th>
                  <th className="p-2">Donateur</th>
                </tr>
              </thead>
              <tbody>
                {lignes.slice(0, 50).map((l) => (
                  <tr key={l.ligne} className="border-b border-trait">
                    <td className="p-2">{l.nom}</td>
                    <td className="p-2">{l.quantite}</td>
                    <td className="p-2 whitespace-nowrap">{centimesVersEuros(l.valeurCents)}</td>
                    <td className="p-2">{l.jeu}</td>
                    <td className="p-2">{l.donateur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {lignes.length > 50 && <p className="p-2 text-doux">Et {lignes.length - 50} autre(s).</p>}
          </div>
          <button
            type="button"
            className="bouton"
            disabled={enCours}
            onClick={() =>
              demarrer(async () => {
                setResultat(await importerRecompenses(lignes));
              })
            }
          >
            {enCours ? "Import…" : `Importer ${lignes.length} récompense(s)`}
          </button>
        </>
      )}

      {resultat?.erreur && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          {resultat.erreur}
        </p>
      )}
      {resultat?.importees != null && (
        <div role="status" className="flex flex-col gap-3 rounded-bouton bg-ok-fond p-3">
          <p className="font-bold text-ok">
            {resultat.importees} récompense(s) importée(s)
            {resultat.donateursCrees ? `, ${resultat.donateursCrees} donateur(s) créé(s)` : ""}. Les catégories ont été attribuées
            automatiquement.
          </p>
          <Link href="/recompenses?vue=a_classer" className="bouton">
            Voir les récompenses à classer
          </Link>
        </div>
      )}
    </div>
  );
}
