"use client";

import { useState, useTransition } from "react";
import { Message, type EtatAction } from "@/components/formulaire";
import { supprimerReservation } from "./actions";

export function BoutonSupprimerReservation({ id, nom }: { id: string; nom: string }) {
  const [etat, setEtat] = useState<EtatAction>({});
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={enCours}
        onClick={() => window.confirm(`Supprimer la réservation de ${nom} ?`) && demarrer(async () => setEtat(await supprimerReservation(id)))}
        className="bouton bouton-secondaire text-alerte shadow-[inset_0_0_0_2px_var(--color-alerte)]"
      >
        Supprimer la réservation
      </button>
      <Message etat={etat} />
    </div>
  );
}
