"use client";

import { useActionState } from "react";
import { Message, type EtatAction } from "@/components/formulaire";
import { supprimerRecompense } from "../actions";

export function BoutonSuppression({ id }: { id: string }) {
  const [etat, envoyer, enCours] = useActionState(supprimerRecompense.bind(null, id), {} as EtatAction);
  return (
    <form
      action={envoyer}
      onSubmit={(e) => {
        if (!confirm("Supprimer cette récompense et ses enveloppes non imprimées ?")) e.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <button type="submit" disabled={enCours} className="bouton bouton-secondaire text-alerte shadow-[inset_0_0_0_2px_var(--color-alerte)]">
        Supprimer la récompense
      </button>
      <Message etat={etat} />
    </form>
  );
}
