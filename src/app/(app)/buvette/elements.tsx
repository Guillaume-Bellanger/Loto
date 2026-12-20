"use client";

import { useActionState, useState, useTransition } from "react";
import { Message, type EtatAction } from "@/components/formulaire";
import { ajouterComposant, mouvementStock, retirerComposant, supprimerProduit } from "./actions";

/** Entrée de stock ou comptage, pour tous les membres. */
export function FormulaireStock({ produitId, nom }: { produitId: string; nom: string }) {
  const [etat, envoyer, enCours] = useActionState(mouvementStock.bind(null, produitId), {} as EtatAction);
  return (
    <form action={envoyer} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`qte-${produitId}`}>
          Quantité pour {nom}
        </label>
        <input id={`qte-${produitId}`} name="quantite" inputMode="numeric" placeholder="Quantité" className="champ min-h-12 w-28" />
        <select name="motif" aria-label="Type de mouvement" className="champ min-h-12 flex-1">
          <option value="entree">Ajouter (courses)</option>
          <option value="correction">Stock compté</option>
        </select>
        <button type="submit" disabled={enCours} className="bouton bouton-secondaire min-h-12 shrink-0 px-4 text-base">
          OK
        </button>
      </div>
      <Message etat={etat} />
    </form>
  );
}

type Option = { id: string; nom: string };

/** Composition d'un produit (bureau) : ce qu'il décompte à la vente. */
export function Composition({ produitId, composants, options }: { produitId: string; composants: (Option & { quantite: number })[]; options: Option[] }) {
  const [etat, envoyer, enCours] = useActionState(ajouterComposant.bind(null, produitId), {} as EtatAction);
  const [retrait, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <p className="font-bold">Composition</p>
      <p className="text-sm text-doux">
        Pour un menu : la vente décompte le stock de chaque produit de la liste, pas celui du menu.
      </p>
      {composants.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {composants.map((c) => (
            <li key={c.id} className="flex items-center rounded-full bg-fond pl-3">
              {c.quantite} × {c.nom}
              <button
                type="button"
                disabled={retrait}
                onClick={() => demarrer(() => retirerComposant(produitId, c.id))}
                className="ml-1 flex size-10 items-center justify-center rounded-full text-xl text-doux"
                aria-label={`Retirer ${c.nom} de la composition`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form action={envoyer} className="flex gap-2">
        <select name="composant" aria-label="Produit à ajouter" className="champ min-h-11 flex-1" defaultValue="">
          <option value="" disabled>
            Ajouter un produit…
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nom}
            </option>
          ))}
        </select>
        <input name="quantite" inputMode="numeric" defaultValue={1} aria-label="Quantité" className="champ min-h-11 w-16 text-center" />
        <button type="submit" disabled={enCours} className="bouton bouton-secondaire min-h-11 shrink-0 text-base">
          Ajouter
        </button>
      </form>
      <Message etat={etat} />
    </div>
  );
}

export function BoutonSupprimerProduit({ id, nom }: { id: string; nom: string }) {
  const [etat, setEtat] = useState<EtatAction>({});
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={enCours}
        onClick={() => window.confirm(`Supprimer « ${nom} » ?`) && demarrer(async () => setEtat(await supprimerProduit(id)))}
        className="bouton bouton-secondaire text-alerte shadow-[inset_0_0_0_2px_var(--color-alerte)]"
      >
        Supprimer le produit
      </button>
      <Message etat={etat} />
    </div>
  );
}
