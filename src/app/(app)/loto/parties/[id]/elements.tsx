"use client";

import { useActionState } from "react";
import { Message, type EtatAction } from "@/components/formulaire";
import type { Rang } from "@/lib/loto";
import { ajouterLot, annulerRemiseLot, retirerLot, supprimerPartie } from "../../actions";

export function AjoutLot({ partieId, rang, options }: { partieId: string; rang: Rang; options: { id: string; libelle: string }[] }) {
  const [etat, envoyer, enCours] = useActionState(ajouterLot.bind(null, partieId, rang), {} as EtatAction);
  if (options.length === 0) return <p className="text-sm text-doux">Plus aucun lot du loto disponible.</p>;
  return (
    <form action={envoyer} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <select name="recompense" aria-label="Lot à ajouter" className="champ min-h-11" defaultValue="">
          <option value="" disabled>
            Ajouter un lot…
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.libelle}
            </option>
          ))}
        </select>
        <button type="submit" disabled={enCours} className="bouton bouton-secondaire min-h-11 shrink-0 text-base">
          Ajouter
        </button>
      </div>
      <Message etat={etat} />
    </form>
  );
}

export function ActionLot({ lotId, remis }: { lotId: string; remis: boolean }) {
  const [etat, envoyer, enCours] = useActionState((remis ? annulerRemiseLot : retirerLot).bind(null, lotId), {} as EtatAction);
  return (
    <form
      action={envoyer}
      onSubmit={(e) => {
        if (remis && !confirm("Annuler la remise de ce lot ?")) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <button type="submit" disabled={enCours} className="min-h-11 px-2 text-encre underline">
        {remis ? "Annuler la remise" : "Retirer"}
      </button>
      {etat.erreur && <span className="text-sm font-bold text-alerte">{etat.erreur}</span>}
    </form>
  );
}

export function SuppressionPartie({ id }: { id: string }) {
  const [etat, envoyer, enCours] = useActionState(supprimerPartie.bind(null, id), {} as EtatAction);
  return (
    <form
      action={envoyer}
      onSubmit={(e) => {
        if (!confirm("Supprimer cette partie ? Ses lots redeviennent disponibles.")) e.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <button type="submit" disabled={enCours} className="bouton bouton-secondaire text-alerte shadow-[inset_0_0_0_2px_var(--color-alerte)]">
        Supprimer la partie
      </button>
      <Message etat={etat} />
    </form>
  );
}
