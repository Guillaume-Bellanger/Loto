"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { normaliserTexte } from "@/lib/texte";
import { centimesVersEuros } from "@/lib/montants";
import { pointerArrivee } from "@/app/(app)/repas/actions";

type Resa = {
  id: string;
  nom: string;
  couverts: number;
  menus: string;
  montant_cents: number;
  paye: boolean;
  arrive: boolean;
};

const MODES = [
  ["cb", "CB"],
  ["especes", "Espèces"],
  ["cheque", "Chèque"],
] as const;

export function Arrivees({ evenement, reservations }: { evenement: string | null; reservations: Resa[] }) {
  const router = useRouter();
  const [recherche, setRecherche] = useState("");
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string>();
  const [enCours, demarrer] = useTransition();

  const filtre = normaliserTexte(recherche);
  const affichees = reservations
    .filter((r) => !filtre || normaliserTexte(r.nom).includes(filtre))
    .toSorted((a, b) => Number(a.arrive) - Number(b.arrive) || a.nom.localeCompare(b.nom, "fr"));
  const total = reservations.reduce((n, r) => n + r.couverts, 0);
  const arrives = reservations.filter((r) => r.arrive).reduce((n, r) => n + r.couverts, 0);

  function pointer(r: Resa, arrive: boolean, mode: (typeof MODES)[number][0] | null = null) {
    setErreur(undefined);
    demarrer(async () => {
      const res = await pointerArrivee(r.id, arrive, mode);
      if (res.erreur) setErreur(res.erreur);
      else {
        setOuverte(null);
        setRecherche("");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-fond">
      <header className="flex items-center gap-3 bg-encre px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-papier">
        <Link href="/repas" className="flex min-h-11 items-center font-bold underline">
          Quitter
        </Link>
        <span className="flex-1 truncate text-sm">{evenement ?? "Aucun événement"}</span>
        <span className="font-code font-bold" aria-label={`${arrives} couverts arrivés sur ${total}`}>
          {arrives} / {total}
        </span>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 p-4">
        <h1 className="text-2xl font-bold text-encre">Accueil des convives</h1>
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Chercher un nom"
          aria-label="Chercher un nom"
          className="champ min-h-14 text-lg"
        />
        {erreur && (
          <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
            {erreur}
          </p>
        )}
        {reservations.length === 0 && <p className="rounded-bouton bg-papier p-4">Aucune réservation pour cet événement.</p>}
        <ul className="flex flex-col gap-2">
          {affichees.map((r) => (
            <li key={r.id} className={`flex flex-col gap-3 rounded-bouton p-3 ${r.arrive ? "bg-ok-fond" : "bg-papier"}`}>
              <div className="flex items-center gap-3">
                <span className="flex flex-1 flex-col">
                  <span className="text-lg font-bold">{r.nom}</span>
                  <span className="text-doux">
                    {r.couverts} couvert{r.couverts > 1 ? "s" : ""}
                    {r.menus ? ` : ${r.menus}` : ""}
                  </span>
                  <span className={r.paye ? "text-ok" : "font-bold text-alerte"}>
                    {r.paye ? "Payé" : `À payer : ${centimesVersEuros(r.montant_cents) || "0 €"}`}
                  </span>
                </span>
                {r.arrive ? (
                  <button type="button" disabled={enCours} onClick={() => pointer(r, false)} className="bouton bouton-secondaire min-h-12 px-3 text-base">
                    Annuler l&apos;arrivée
                  </button>
                ) : r.paye ? (
                  <button type="button" disabled={enCours} onClick={() => pointer(r, true)} className="bouton min-h-14 px-5">
                    Arrivé
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={enCours}
                    onClick={() => setOuverte(ouverte === r.id ? null : r.id)}
                    aria-expanded={ouverte === r.id}
                    className="bouton min-h-14 px-5"
                  >
                    Arrivé
                  </button>
                )}
              </div>
              {ouverte === r.id && !r.arrive && (
                <div className="flex flex-col gap-2">
                  <p className="font-bold">Paiement de {centimesVersEuros(r.montant_cents) || "0 €"} sur place :</p>
                  <div className="grid grid-cols-3 gap-2">
                    {MODES.map(([mode, nom]) => (
                      <button key={mode} type="button" disabled={enCours} onClick={() => pointer(r, true, mode)} className="bouton min-h-12 px-2 text-base">
                        {nom}
                      </button>
                    ))}
                  </div>
                  <button type="button" disabled={enCours} onClick={() => pointer(r, true)} className="bouton bouton-secondaire min-h-12 text-base">
                    Arrivé, paiement plus tard
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
