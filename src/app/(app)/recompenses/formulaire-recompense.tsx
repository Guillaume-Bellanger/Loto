"use client";

import { useActionState, useMemo, useState } from "react";
import { categoriser, type CategorieAvecMots } from "@/lib/categorisation";
import { eurosVersCentimes } from "@/lib/montants";
import { ChampPhoto } from "@/components/photo";
import { Champ, Message, type EtatAction } from "@/components/formulaire";
import { enregistrerRecompense } from "./actions";

export type ValeursRecompense = {
  id: string | null;
  nom: string;
  valeur: string;
  quantite: number;
  jeu: "tombola" | "loto";
  categorieId: string | null;
  categorieForcee: boolean;
  collecte: "a_recuperer" | "recu";
  notes: string;
  photoPath: string | null;
  photoUrl: string | null;
  donateurId: string | null;
  remerciement: boolean;
};

type Props = {
  valeurs: ValeursRecompense;
  evenementId: string;
  categories: CategorieAvecMots[];
  seuilSuperLotCents: number;
  bureau: boolean;
  donateurs: { id: string; nom: string }[];
};

function Choix({ name, valeur, actuel, children }: { name: string; valeur: string; actuel: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-cible flex-1 items-center justify-center gap-2 rounded-bouton border-2 border-trait bg-papier px-3 font-bold has-checked:border-encre has-checked:bg-encre has-checked:text-papier">
      <input type="radio" name={name} value={valeur} defaultChecked={actuel === valeur} className="sr-only" />
      {children}
    </label>
  );
}

export function FormulaireRecompense({ valeurs, evenementId, categories, seuilSuperLotCents, bureau, donateurs }: Props) {
  const [etat, envoyer, enCours] = useActionState(enregistrerRecompense.bind(null, valeurs.id), {} as EtatAction);
  const [nom, setNom] = useState(valeurs.nom);
  const [valeur, setValeur] = useState(valeurs.valeur);
  const [choixCategorie, setChoixCategorie] = useState(valeurs.categorieForcee && valeurs.categorieId ? valeurs.categorieId : "auto");
  const [donateur, setDonateur] = useState(valeurs.donateurId ?? "");

  // Aperçu en direct de la catégorie automatique (le serveur refait le calcul à l'enregistrement).
  const suggestion = useMemo(() => {
    const centimes = eurosVersCentimes(valeur);
    const r = categoriser(nom, Number.isNaN(centimes) ? null : centimes, seuilSuperLotCents, categories);
    const c = categories.find((x) => x.id === r.categorieId);
    if (!c) return "À classer";
    return `${c.lettre}, ${c.nom}${r.raison === "mot_cle" ? ` (mot-clé « ${r.mot} »)` : r.raison === "super_lot" ? " (valeur au-dessus du seuil)" : ""}`;
  }, [nom, valeur, categories, seuilSuperLotCents]);

  return (
    <form action={envoyer} className="flex flex-col gap-5">
      <Champ label="Nom" htmlFor="nom">
        <input id="nom" name="nom" required maxLength={160} value={nom} onChange={(e) => setNom(e.target.value)} className="champ" autoComplete="off" />
      </Champ>

      <div className="grid grid-cols-2 gap-3">
        <Champ label="Valeur" aide="(€)" htmlFor="valeur">
          <input id="valeur" name="valeur" inputMode="decimal" value={valeur} onChange={(e) => setValeur(e.target.value)} className="champ" />
        </Champ>
        <Champ label="Quantité" htmlFor="quantite">
          <input id="quantite" name="quantite" type="number" inputMode="numeric" min={1} max={1000} required defaultValue={valeurs.quantite} className="champ" />
        </Champ>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 font-bold">Jeu</legend>
        <div className="flex gap-2">
          <Choix name="jeu" valeur="tombola" actuel={valeurs.jeu}>Tombola</Choix>
          <Choix name="jeu" valeur="loto" actuel={valeurs.jeu}>Loto</Choix>
        </div>
      </fieldset>

      <Champ label="Catégorie" htmlFor="categorie">
        <select id="categorie" name="categorie" value={choixCategorie} onChange={(e) => setChoixCategorie(e.target.value)} className="champ">
          <option value="auto">Automatique</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.lettre}, {c.nom} (choix manuel)
            </option>
          ))}
        </select>
        {choixCategorie === "auto" && (
          <p className="text-doux" aria-live="polite">
            Suggestion : <strong className="text-texte">{suggestion}</strong>
          </p>
        )}
      </Champ>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 font-bold">Collecte</legend>
        <div className="flex gap-2">
          <Choix name="collecte" valeur="a_recuperer" actuel={valeurs.collecte}>À récupérer</Choix>
          <Choix name="collecte" valeur="recu" actuel={valeurs.collecte}>Reçu</Choix>
        </div>
      </fieldset>

      {bureau && (
        <div className="flex flex-col gap-3 rounded-bouton border-2 border-dashed border-trait p-3">
          <Champ label="Donateur" htmlFor="donateur">
            <select id="donateur" name="donateur" value={donateur} onChange={(e) => setDonateur(e.target.value)} className="champ">
              <option value="">Aucun</option>
              {donateurs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nom}
                </option>
              ))}
              <option value="nouveau">Nouveau donateur…</option>
            </select>
          </Champ>
          {donateur === "nouveau" && (
            <Champ label="Nom du nouveau donateur" htmlFor="nouveau_donateur">
              <input id="nouveau_donateur" name="nouveau_donateur" required className="champ" />
            </Champ>
          )}
          <label className="flex min-h-cible items-center gap-3">
            <input type="checkbox" name="remerciement" defaultChecked={valeurs.remerciement} className="size-6" />
            Remerciement envoyé
          </label>
        </div>
      )}

      <ChampPhoto evenementId={evenementId} cheminInitial={valeurs.photoPath} urlInitiale={valeurs.photoUrl} />

      <Champ label="Notes" aide="(facultatif)" htmlFor="notes">
        <textarea id="notes" name="notes" rows={3} defaultValue={valeurs.notes} className="champ py-3" />
      </Champ>

      <Message etat={etat} />

      <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 bg-fond/95 px-4 py-3 backdrop-blur">
        <button type="submit" className="bouton" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        {!valeurs.id && (
          <button type="submit" name="suite" value="nouvelle" className="bouton bouton-secondaire" disabled={enCours}>
            Enregistrer et en saisir une autre
          </button>
        )}
      </div>
    </form>
  );
}
