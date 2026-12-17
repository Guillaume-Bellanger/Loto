"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Message, type EtatAction } from "@/components/formulaire";
import { marquerImprimees } from "./actions";

/** Barre d'outils à l'écran (masquée à l'impression). */
export function BarreImpression({ ids, aMarquer, children }: { ids: string[]; aMarquer: boolean; children?: React.ReactNode }) {
  const [etat, envoyer, enCours] = useActionState(marquerImprimees.bind(null, ids), {} as EtatAction);
  return (
    <div className="flex flex-col gap-3 bg-fond p-4 print:hidden">
      <Link href="/" className="min-h-11 content-center text-encre underline">
        Retour à l&apos;accueil
      </Link>
      {children}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="bouton" onClick={() => window.print()} disabled={ids.length === 0}>
          Imprimer
        </button>
        {aMarquer && (
          <form action={envoyer}>
            <button type="submit" className="bouton bouton-secondaire" disabled={enCours || ids.length === 0 || Boolean(etat.ok)}>
              {enCours ? "Enregistrement…" : "Marquer comme imprimées"}
            </button>
          </form>
        )}
      </div>
      <Message etat={etat} />
    </div>
  );
}
