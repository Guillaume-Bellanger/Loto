"use client";

import { useActionState } from "react";
import { accepterInvitation, type EtatInvitation } from "./actions";

export function FormulaireInvitation({ token }: { token: string }) {
  const [etat, envoyer, enCours] = useActionState(
    accepterInvitation.bind(null, token),
    {} satisfies EtatInvitation,
  );

  return (
    <form action={envoyer} className="flex flex-col gap-4">
      <label htmlFor="nom" className="font-bold">
        Prénom et nom
      </label>
      <input id="nom" name="nom" autoComplete="name" required maxLength={80} defaultValue={etat.nom} className="champ" />
      <label htmlFor="email" className="font-bold">
        Adresse mail
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        defaultValue={etat.email}
        className="champ"
      />
      <p className="text-doux">
        Vérifiez-la bien : elle vous servira à vous reconnecter plus tard, par exemple sur un autre téléphone (code à 6 chiffres
        reçu par mail).
      </p>
      <button type="submit" className="bouton" disabled={enCours}>
        {enCours ? "Création…" : "Rejoindre l'équipe"}
      </button>
      {etat.erreur && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
