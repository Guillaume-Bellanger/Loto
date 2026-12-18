"use client";

import { useState, useTransition } from "react";
import { modifierMembre } from "./actions";

type Props = { id: string; nom: string; role: "bureau" | "benevole"; actif: boolean; estMoi: boolean };

export function LigneMembre({ id, nom, role, actif, estMoi }: Props) {
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string>();

  function changer(changement: { role?: "bureau" | "benevole"; actif?: boolean }) {
    setErreur(undefined);
    demarrer(async () => {
      const r = await modifierMembre(id, changement);
      if (r.erreur) setErreur(r.erreur);
    });
  }

  return (
    <li className={`flex flex-col gap-2 rounded-bouton bg-papier p-4 ${actif ? "" : "opacity-60"}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-lg font-bold">{nom}</span>
        <span className="text-doux">
          {role === "bureau" ? "Bureau" : "Bénévole"}
          {!actif && ", désactivé"}
        </span>
      </div>
      {!estMoi && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={enCours}
            className="bouton bouton-secondaire min-h-11 text-base"
            onClick={() => changer({ role: role === "bureau" ? "benevole" : "bureau" })}
          >
            {role === "bureau" ? "Passer bénévole" : "Passer au bureau"}
          </button>
          <button
            type="button"
            disabled={enCours}
            className="bouton bouton-secondaire min-h-11 text-base"
            onClick={() => changer({ actif: !actif })}
          >
            {actif ? "Retirer l'accès" : "Rendre l'accès"}
          </button>
        </div>
      )}
      {erreur && <p role="alert" className="font-bold text-alerte">{erreur}</p>}
    </li>
  );
}
