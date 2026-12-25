"use client";

import { useActionState } from "react";
import { BoutonPartager } from "@/components/bouton-partager";
import { creerInvitation, type EtatNouvelleInvitation } from "./actions";

const CHOIX = [
  { valeur: "equipe", titre: "Lien d'équipe", detail: "Un seul lien pour tous les bénévoles, à poster dans le groupe ou à faire scanner, valable jusqu'au lendemain du loto" },
  { valeur: "benevole", titre: "Un bénévole", detail: "Lien pour une seule personne" },
  { valeur: "bureau", titre: "Un membre du bureau", detail: "Lien pour une seule personne, avec tous les droits" },
] as const;

export function NouvelleInvitation() {
  const [etat, envoyer, enCours] = useActionState(creerInvitation, {} satisfies EtatNouvelleInvitation);

  return (
    <div className="flex flex-col gap-4 rounded-bouton bg-papier p-4">
      <h2 className="text-xl font-bold text-encre">Inviter</h2>
      <form action={envoyer} className="flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">Pour qui ?</legend>
          {CHOIX.map((c, i) => (
            <label
              key={c.valeur}
              className="flex min-h-cible items-start gap-3 rounded-bouton border-2 border-trait p-3 has-checked:border-encre has-checked:bg-fond"
            >
              <input type="radio" name="type" value={c.valeur} defaultChecked={i === 0} className="mt-1 size-5 shrink-0" />
              <span>
                <span className="block font-bold">{c.titre}</span>
                <span className="text-doux">{c.detail}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <label htmlFor="note" className="font-bold">
          Note <span className="font-normal text-doux">(facultatif, pour vous repérer : un prénom, « groupe WhatsApp »)</span>
        </label>
        <input id="note" name="note" maxLength={120} className="champ" />
        <button type="submit" className="bouton" disabled={enCours}>
          {enCours ? "Création…" : "Créer le lien"}
        </button>
      </form>

      {etat.erreur && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          {etat.erreur}
        </p>
      )}
      {etat.lien && (
        <div className="flex flex-col gap-3 rounded-bouton bg-ok-fond p-3">
          <p className="font-bold text-ok">
            {etat.equipe
              ? "Lien d'équipe créé pour tous les bénévoles. Sa date de fin et son QR code sont dans la liste ci-dessous."
              : "Lien créé, valable 7 jours et une seule fois."}
          </p>
          <p className="break-all font-code text-sm">{etat.lien}</p>
          <BoutonPartager key={etat.lien} lien={etat.lien} texte="Ton lien pour rejoindre l'équipe :" />
        </div>
      )}
    </div>
  );
}
