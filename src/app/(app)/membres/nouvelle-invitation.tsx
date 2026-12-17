"use client";

import { useActionState, useState } from "react";
import { creerInvitation, type EtatNouvelleInvitation } from "./actions";

export function NouvelleInvitation() {
  const [etat, envoyer, enCours] = useActionState(creerInvitation, {} satisfies EtatNouvelleInvitation);
  const [copie, setCopie] = useState(false);

  async function partager(lien: string) {
    if (navigator.share) {
      await navigator.share({ title: "Invitation", text: "Ton lien pour rejoindre l'équipe :", url: lien }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-bouton bg-papier p-4">
      <h2 className="text-xl font-bold text-encre">Inviter quelqu&apos;un</h2>
      <form action={envoyer} className="flex flex-col gap-3" onSubmit={() => setCopie(false)}>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-2 font-bold">Rôle</legend>
          <label className="flex min-h-cible items-center gap-2 rounded-bouton border-2 border-trait px-3 has-checked:border-encre has-checked:bg-fond">
            <input type="radio" name="role" value="benevole" defaultChecked className="size-5" />
            Bénévole
          </label>
          <label className="flex min-h-cible items-center gap-2 rounded-bouton border-2 border-trait px-3 has-checked:border-encre has-checked:bg-fond">
            <input type="radio" name="role" value="bureau" className="size-5" />
            Bureau
          </label>
        </fieldset>
        <label htmlFor="note" className="font-bold">
          Pour qui ? <span className="font-normal text-doux">(facultatif, pour vous repérer)</span>
        </label>
        <input id="note" name="note" maxLength={120} className="champ" />
        <button type="submit" className="bouton" disabled={enCours}>
          {enCours ? "Création…" : "Créer un lien d'invitation"}
        </button>
      </form>

      {etat.erreur && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          {etat.erreur}
        </p>
      )}
      {etat.lien && (
        <div className="flex flex-col gap-3 rounded-bouton bg-ok-fond p-3">
          <p className="font-bold text-ok">Lien créé, valable 7 jours et une seule fois.</p>
          <p className="break-all font-code text-sm">{etat.lien}</p>
          <button type="button" className="bouton" onClick={() => partager(etat.lien!)}>
            {copie ? "Lien copié" : "Envoyer le lien"}
          </button>
        </div>
      )}
    </div>
  );
}
