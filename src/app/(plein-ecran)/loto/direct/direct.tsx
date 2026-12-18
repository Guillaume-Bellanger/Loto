"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { LotPartie, Partie } from "@/lib/donnees-loto";
import { NOM_RANG, RANGS, prochainePartie, titrePartie } from "@/lib/loto";
import { centimesVersEuros } from "@/lib/montants";
import { remettreLot, terminerPartie } from "./actions";

type Lot = LotPartie & { photoUrl: string | null };
type PartieAvecPhotos = Omit<Partie, "lots"> & { lots: Lot[] };

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function DirectLoto({ evenement, parties }: { evenement: string; parties: PartieAvecPhotos[] }) {
  const router = useRouter();
  const [choisie, setChoisie] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string>();

  const triees = parties.toSorted((a, b) => a.numero - b.numero);
  const courante = triees.find((p) => p.id === choisie) ?? prochainePartie(triees) ?? triees.at(-1) ?? null;
  const index = courante ? triees.indexOf(courante) : -1;

  function terminer(p: PartieAvecPhotos, valeur: boolean) {
    setErreur(undefined);
    demarrer(async () => {
      const r = await terminerPartie(p.id, valeur);
      if (r.erreur) setErreur(r.erreur);
      else {
        setChoisie(valeur ? (triees[index + 1]?.id ?? p.id) : p.id);
        router.refresh();
      }
    });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-fond">
      <header className="flex items-center justify-between gap-3 bg-encre px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-papier">
        <Link href="/loto" className="flex min-h-11 items-center font-bold underline">
          Quitter
        </Link>
        <span className="truncate text-sm">{evenement}</span>
      </header>

      {!courante ? (
        <p className="m-6 rounded-bouton bg-papier p-4">Aucune partie. Le bureau les crée dans l&apos;écran Loto.</p>
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
          <nav aria-label="Parties" className="flex items-center gap-2">
            <button
              type="button"
              disabled={index <= 0}
              onClick={() => setChoisie(triees[index - 1].id)}
              className="bouton bouton-secondaire min-h-12 px-4 disabled:opacity-30"
              aria-label="Partie précédente"
            >
              Préc.
            </button>
            <div className="flex-1 text-center">
              <p className="text-sm text-doux">
                Partie {index + 1} sur {triees.length}
                {courante.terminee ? ", terminée" : ""}
              </p>
              <h1 className="text-2xl font-bold text-encre">
                {courante.numero}. {titrePartie(courante)}
              </h1>
            </div>
            <button
              type="button"
              disabled={index >= triees.length - 1}
              onClick={() => setChoisie(triees[index + 1].id)}
              className="bouton bouton-secondaire min-h-12 px-4 disabled:opacity-30"
              aria-label="Partie suivante"
            >
              Suiv.
            </button>
          </nav>

          {RANGS.map((rang) => {
            const lots = courante.lots.filter((l) => l.rang === rang);
            return (
              <section key={rang} className="flex flex-col gap-2">
                <h2 className="text-xl font-bold text-encre">{NOM_RANG[rang]}</h2>
                {lots.length === 0 ? (
                  <p className="rounded-bouton bg-papier p-4 text-doux">Pas de lot prévu.</p>
                ) : (
                  lots.map((l) => <CarteLot key={l.id} lot={l} onRemis={() => router.refresh()} />)
                )}
              </section>
            );
          })}

          {erreur && (
            <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
              {erreur}
            </p>
          )}

          <div className="sticky bottom-0 -mx-4 mt-auto bg-fond/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
            {courante.terminee ? (
              <button type="button" disabled={enCours} onClick={() => terminer(courante, false)} className="bouton bouton-secondaire w-full">
                Rouvrir cette partie
              </button>
            ) : (
              <button type="button" disabled={enCours} onClick={() => terminer(courante, true)} className="bouton w-full">
                {index < triees.length - 1 ? "Partie terminée, passer à la suivante" : "Dernière partie terminée"}
              </button>
            )}
          </div>
        </main>
      )}
    </div>
  );
}

function CarteLot({ lot, onRemis }: { lot: Lot; onRemis: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [gagnant, setGagnant] = useState("");
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState<string>();

  function valider() {
    setMessage(undefined);
    demarrer(async () => {
      const r = await remettreLot(lot.id, gagnant);
      if (r.statut === "ok") {
        setOuvert(false);
        onRemis();
      } else if (r.statut === "deja_remis") {
        setMessage(`Déjà remis${r.remisPar ? ` par ${r.remisPar}` : ""}.`);
        onRemis();
      } else setMessage(r.message ?? "Lot introuvable.");
    });
  }

  return (
    <article className={`flex flex-col gap-3 rounded-bouton p-4 ${lot.remis ? "bg-ok-fond" : "bg-papier"}`}>
      <div className="flex items-center gap-3">
        {lot.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={lot.photoUrl} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-2xl font-bold">{lot.nom}</p>
          {lot.valeurCents != null && <p className="text-doux">Valeur : {centimesVersEuros(lot.valeurCents)}</p>}
          {lot.remis && (
            <p className="font-bold text-ok">
              Remis à {heure.format(new Date(lot.remisLe!))}
              {lot.gagnant ? ` à ${lot.gagnant}` : ""}
            </p>
          )}
        </div>
      </div>
      {!lot.remis &&
        (ouvert ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`gagnant-${lot.id}`} className="font-bold">
              Nom du gagnant <span className="font-normal text-doux">(facultatif)</span>
            </label>
            <input id={`gagnant-${lot.id}`} value={gagnant} onChange={(e) => setGagnant(e.target.value)} maxLength={120} autoComplete="off" className="champ" />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setOuvert(false)} className="bouton bouton-secondaire">
                Annuler
              </button>
              <button type="button" disabled={enCours} onClick={valider} className="bouton bg-ok">
                {enCours ? "Enregistrement…" : "Confirmer"}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setOuvert(true)} className="bouton bg-ok text-xl">
            Remis
          </button>
        ))}
      {message && (
        <p role="alert" className="font-bold text-alerte">
          {message}
        </p>
      )}
    </article>
  );
}
