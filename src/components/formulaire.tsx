"use client";

import { useActionState, type ReactNode } from "react";

export type EtatAction = { erreur?: string; ok?: string };

type Props = {
  action: (etat: EtatAction, formulaire: FormData) => Promise<EtatAction>;
  children: ReactNode;
  className?: string;
  libelle?: string;
  libelleEnCours?: string;
  boutonSecondaire?: boolean;
};

/** Formulaire relié à une action serveur, avec message d'erreur ou de confirmation. */
export function Formulaire({ action, children, className, libelle = "Enregistrer", libelleEnCours = "Enregistrement…", boutonSecondaire }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <form action={envoyer} className={className ?? "flex flex-col gap-3"}>
      {children}
      <button type="submit" className={`bouton ${boutonSecondaire ? "bouton-secondaire" : ""}`} disabled={enCours}>
        {enCours ? libelleEnCours : libelle}
      </button>
      <Message etat={etat} />
    </form>
  );
}

export function Message({ etat }: { etat: EtatAction }) {
  if (etat.erreur) {
    return (
      <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
        {etat.erreur}
      </p>
    );
  }
  if (etat.ok) {
    return (
      <p role="status" className="rounded-bouton bg-ok-fond p-3 font-bold text-ok">
        {etat.ok}
      </p>
    );
  }
  return null;
}

/** Champ avec libellé au-dessus. */
export function Champ({ label, aide, children, htmlFor }: { label: string; aide?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-bold">
        {label}
        {aide && <span className="font-normal text-doux"> {aide}</span>}
      </label>
      {children}
    </div>
  );
}
