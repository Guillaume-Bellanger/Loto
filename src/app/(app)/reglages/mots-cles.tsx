"use client";

import { useActionState, useTransition } from "react";
import { ajouterMotCle, supprimerMotCle } from "./actions";
import { Message, type EtatAction } from "@/components/formulaire";

export function MotsCles({ categorieId, mots }: { categorieId: string; mots: string[] }) {
  const [etat, envoyer, enCours] = useActionState(ajouterMotCle.bind(null, categorieId), {} as EtatAction);
  const [suppression, demarrer] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-2" aria-label="Mots-clés">
        {mots.map((mot) => (
          <li key={mot} className="flex items-center rounded-full bg-fond pl-3">
            {mot}
            <button
              type="button"
              disabled={suppression}
              onClick={() => demarrer(() => supprimerMotCle(categorieId, mot))}
              className="ml-1 flex size-10 items-center justify-center rounded-full text-xl text-doux"
              aria-label={`Retirer le mot-clé ${mot}`}
            >
              ×
            </button>
          </li>
        ))}
        {mots.length === 0 && <li className="text-doux">Aucun mot-clé.</li>}
      </ul>
      <form action={envoyer} className="flex gap-2">
        <input name="mot" aria-label="Nouveau mot-clé" placeholder="Ajouter (séparés par des virgules)" className="champ min-h-11" />
        <button type="submit" className="bouton bouton-secondaire min-h-11 shrink-0 text-base" disabled={enCours}>
          Ajouter
        </button>
      </form>
      <Message etat={etat} />
    </div>
  );
}
