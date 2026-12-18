"use client";

import { useTransition } from "react";
import { Champ, Formulaire } from "@/components/formulaire";
import { enregistrerDonateur, marquerRemercie } from "./actions";

export type Donateur = {
  id: string;
  nom: string;
  contact: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  notes: string | null;
};

export function BoutonRemerciement({ donateurId, envoye }: { donateurId: string; envoye: boolean }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => demarrer(() => marquerRemercie(donateurId, !envoye))}
      className={`bouton min-h-11 text-base ${envoye ? "bouton-secondaire" : ""}`}
    >
      {envoye ? "Annuler « remercié »" : "Marquer remercié"}
    </button>
  );
}

export function FormulaireDonateur({ donateur }: { donateur?: Donateur }) {
  const id = donateur?.id ?? "nouveau";
  return (
    <Formulaire action={enregistrerDonateur.bind(null, donateur?.id ?? null)} libelle={donateur ? "Enregistrer" : "Ajouter le donateur"}>
      <Champ label="Nom" htmlFor={`nom-${id}`}>
        <input id={`nom-${id}`} name="nom" required defaultValue={donateur?.nom} className="champ" />
      </Champ>
      <Champ label="Personne à contacter" htmlFor={`contact-${id}`}>
        <input id={`contact-${id}`} name="contact" defaultValue={donateur?.contact ?? ""} className="champ" />
      </Champ>
      <div className="grid gap-3 sm:grid-cols-2">
        <Champ label="Téléphone" htmlFor={`tel-${id}`}>
          <input id={`tel-${id}`} name="telephone" type="tel" inputMode="tel" defaultValue={donateur?.telephone ?? ""} className="champ" />
        </Champ>
        <Champ label="Mail" htmlFor={`email-${id}`}>
          <input id={`email-${id}`} name="email" type="email" inputMode="email" defaultValue={donateur?.email ?? ""} className="champ" />
        </Champ>
      </div>
      <Champ label="Adresse" htmlFor={`adresse-${id}`}>
        <input id={`adresse-${id}`} name="adresse" defaultValue={donateur?.adresse ?? ""} className="champ" />
      </Champ>
      <Champ label="Notes" htmlFor={`notes-${id}`}>
        <textarea id={`notes-${id}`} name="notes" rows={2} defaultValue={donateur?.notes ?? ""} className="champ py-3" />
      </Champ>
    </Formulaire>
  );
}
