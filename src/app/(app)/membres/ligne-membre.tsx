"use client";

import { useState, useTransition } from "react";
import { corrigerEmail, modifierMembre } from "./actions";

type Props = {
  id: string;
  nom: string;
  role: "bureau" | "benevole";
  actif: boolean;
  estMoi: boolean;
  email: string | null;
  /** Adresse prouvée par une connexion avec un code reçu par mail. */
  mailVerifie: boolean;
  corrigeable: boolean;
};

export function LigneMembre({ id, nom, role, actif, estMoi, email, mailVerifie, corrigeable }: Props) {
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string>();
  const [ok, setOk] = useState<string>();
  const [correction, setCorrection] = useState(false);

  function corriger(f: FormData) {
    setErreur(undefined);
    setOk(undefined);
    demarrer(async () => {
      const r = await corrigerEmail(id, String(f.get("email") ?? ""));
      if (r.erreur) setErreur(r.erreur);
      else {
        setOk(r.ok);
        setCorrection(false);
      }
    });
  }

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
      {email && (
        <p className="-mt-1 break-all text-sm text-doux">
          {email}
          {!mailVerifie && " (pas encore confirmée par un code)"}
        </p>
      )}
      {correction && (
        <form action={corriger} className="flex flex-col gap-2">
          <label htmlFor={`email-${id}`} className="font-bold">
            Bonne adresse mail
          </label>
          <input id={`email-${id}`} name="email" type="email" inputMode="email" required defaultValue={email ?? ""} className="champ" />
          <div className="flex gap-2">
            <button type="submit" disabled={enCours} className="bouton min-h-11 text-base">
              Enregistrer
            </button>
            <button type="button" className="bouton bouton-secondaire min-h-11 text-base" onClick={() => setCorrection(false)}>
              Annuler
            </button>
          </div>
        </form>
      )}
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
          {corrigeable && !correction && (
            <button type="button" disabled={enCours} className="bouton bouton-secondaire min-h-11 text-base" onClick={() => setCorrection(true)}>
              Corriger le mail
            </button>
          )}
        </div>
      )}
      {erreur && <p role="alert" className="font-bold text-alerte">{erreur}</p>}
      {ok && <p role="status" className="font-bold text-ok">{ok}</p>}
    </li>
  );
}
