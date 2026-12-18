"use client";

import { useActionState } from "react";
import { envoyerCode, verifierCode, type EtatConnexion } from "./actions";

async function action(etat: EtatConnexion, formulaire: FormData): Promise<EtatConnexion> {
  return etat.etape === "email" ? envoyerCode(etat, formulaire) : verifierCode(etat, formulaire);
}

export function FormulaireConnexion({ emailInitial = "" }: { emailInitial?: string }) {
  const [etat, envoyer, enCours] = useActionState(action, {
    etape: emailInitial ? "code" : "email",
    email: emailInitial,
  } satisfies EtatConnexion);

  return (
    <form action={envoyer} className="flex flex-col gap-4">
      {etat.etape === "email" ? (
        <>
          <label htmlFor="email" className="font-bold">
            Votre adresse mail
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
          <button type="submit" className="bouton" disabled={enCours}>
            {enCours ? "Envoi…" : "Recevoir un code"}
          </button>
        </>
      ) : (
        <>
          <p>
            Code envoyé à <strong>{etat.email}</strong>
          </p>
          {etat.info && <p className="text-doux">{etat.info}</p>}
          <label htmlFor="code" className="font-bold">
            Code reçu par mail
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={9}
            required
            autoFocus
            className="champ text-center font-code text-3xl tracking-[0.4em]"
          />
          <button type="submit" className="bouton" disabled={enCours}>
            {enCours ? "Vérification…" : "Se connecter"}
          </button>
          <button
            type="submit"
            name="action"
            value="changer"
            formNoValidate
            className="bouton bouton-secondaire"
          >
            Changer d&apos;adresse
          </button>
        </>
      )}
      {etat.erreur && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
