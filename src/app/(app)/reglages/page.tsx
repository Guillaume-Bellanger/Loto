import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros, centimesVersSaisie } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import { Champ, Formulaire } from "@/components/formulaire";
import { choisirEvenement, enregistrerCategorie, enregistrerEvenement, enregistrerFormule, enregistrerSeuil } from "./actions";
import { MotsCles } from "./mots-cles";

export const metadata = { title: "Réglages" };

export default async function PageReglages() {
  await exigerBureau();
  const { evenement, seuilSuperLotCents, categories } = await lireContexte();
  const supabase = await creerClientServeur();
  const { data: evenements } = await supabase.from("evenements").select("id, nom, date_evenement").order("cree_le", { ascending: false });
  const { data: formules } = await supabase.from("formules_cartons").select("*").order("ordre").order("prix_cents");
  const triees = categories.toSorted((a, b) => a.priorite - b.priorite || a.lettre.localeCompare(b.lettre));

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Réglages</h1>

      <section className="flex flex-col gap-4 rounded-bouton bg-papier p-4">
        <h2 className="text-xl font-bold text-encre">Événement en cours</h2>
        {evenement ? (
          <Formulaire action={enregistrerEvenement}>
            <input type="hidden" name="id" value={evenement.id} />
            <ChampsEvenement nom={evenement.nom} date={evenement.date_evenement} type={evenement.type} prix={evenement.prix_enveloppe_cents}
              cartons={evenement.cartons_stock}
            />
          </Formulaire>
        ) : (
          <p>Aucun événement en cours. Créez-en un ci-dessous.</p>
        )}

        {evenements && evenements.length > 1 && (
          <Formulaire action={choisirEvenement} libelle="Changer d'événement" boutonSecondaire>
            <Champ label="Autre événement" htmlFor="choix-evenement">
              <select id="choix-evenement" name="id" defaultValue={evenement?.id} className="champ">
                {evenements.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                    {e.date_evenement ? `, ${new Date(e.date_evenement).toLocaleDateString("fr-FR")}` : ""}
                  </option>
                ))}
              </select>
            </Champ>
          </Formulaire>
        )}

        <details className="rounded-bouton border-2 border-trait p-3">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Créer un nouvel événement</summary>
          <Formulaire action={enregistrerEvenement} libelle="Créer l'événement" className="mt-3 flex flex-col gap-3">
            <ChampsEvenement prefixe="nouveau-" />
          </Formulaire>
        </details>
      </section>

      <section className="flex flex-col gap-4 rounded-bouton bg-papier p-4">
        <h2 className="text-xl font-bold text-encre">Super lot</h2>
        <Formulaire action={enregistrerSeuil}>
          <Champ label="Seuil de valeur" aide="(en euros : à partir de ce montant, la récompense passe en Super lot)" htmlFor="seuil">
            <input id="seuil" name="seuil" inputMode="decimal" defaultValue={centimesVersSaisie(seuilSuperLotCents)} className="champ" />
          </Champ>
        </Formulaire>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold text-encre">Formules de cartons</h2>
        <p className="text-doux">
          Ce sont les boutons de la caisse des cartons. Une formule désactivée n&apos;apparaît plus à la caisse ; les ventes déjà
          faites gardent leur prix.
        </p>
        <ul className="flex flex-col gap-3">
          {(formules ?? []).map((fo) => (
            <li key={fo.id} className="rounded-bouton bg-papier p-4">
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                  <span className={`text-lg font-bold ${fo.actif ? "" : "text-doux line-through"}`}>{fo.nom}</span>
                  <span className="ml-auto text-doux">
                    {fo.nb_cartons} carton{fo.nb_cartons > 1 ? "s" : ""}, {centimesVersEuros(fo.prix_cents)}
                    {fo.actif ? "" : ", désactivée"}
                  </span>
                </summary>
                <Formulaire action={enregistrerFormule} className="mt-3 flex flex-col gap-3">
                  <input type="hidden" name="id" value={fo.id} />
                  <ChampsFormule prefixe={fo.id} nom={fo.nom} nb={fo.nb_cartons} prix={fo.prix_cents} ordre={fo.ordre} />
                  <label className="flex min-h-11 items-center gap-3 font-bold">
                    <input type="checkbox" name="actif" defaultChecked={fo.actif} className="size-6" />
                    Proposée à la caisse
                  </label>
                </Formulaire>
              </details>
            </li>
          ))}
        </ul>
        <details className="rounded-bouton bg-papier p-4" open={!formules?.length}>
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter une formule</summary>
          <Formulaire action={enregistrerFormule} libelle="Ajouter la formule" className="mt-3 flex flex-col gap-3">
            <ChampsFormule prefixe="nouvelle" ordre={(formules?.length ?? 0) + 1} />
          </Formulaire>
        </details>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold text-encre">Catégories et mots-clés</h2>
        <p className="text-doux">
          La catégorie est choisie à partir du nom de la récompense, sans tenir compte des accents ni des majuscules. Les catégories
          sont essayées par ordre de priorité (1 d&apos;abord). Sans mot-clé trouvé, la récompense est « À classer ».
        </p>
        <ul className="flex flex-col gap-3">
          {triees.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                  <span className="ticket flex size-11 shrink-0 items-center justify-center font-code text-xl font-bold">{c.lettre}</span>
                  <span className="text-lg font-bold">{c.nom}</span>
                  <span className="ml-auto text-doux">{c.super_lot ? "automatique" : `priorité ${c.priorite}`}</span>
                </summary>
                <Formulaire action={enregistrerCategorie} className="mt-3 grid grid-cols-[5rem_1fr] gap-3">
                  <input type="hidden" name="id" value={c.id} />
                  <Champ label="Lettre" htmlFor={`lettre-${c.id}`}>
                    <input id={`lettre-${c.id}`} name="lettre" maxLength={1} defaultValue={c.lettre} className="champ text-center font-code uppercase" />
                  </Champ>
                  <Champ label="Nom" htmlFor={`nom-${c.id}`}>
                    <input id={`nom-${c.id}`} name="nom" defaultValue={c.nom} className="champ" />
                  </Champ>
                  <div className="col-span-2">
                    <Champ label="Priorité" htmlFor={`priorite-${c.id}`}>
                      <input id={`priorite-${c.id}`} name="priorite" inputMode="numeric" defaultValue={c.priorite} className="champ" />
                    </Champ>
                  </div>
                </Formulaire>
              </details>
              {!c.super_lot && <MotsCles categorieId={c.id} mots={c.mots} />}
            </li>
          ))}
        </ul>
        <details className="rounded-bouton bg-papier p-4">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter une catégorie</summary>
          <Formulaire action={enregistrerCategorie} libelle="Ajouter la catégorie" className="mt-3 grid grid-cols-[5rem_1fr] gap-3">
            <Champ label="Lettre" htmlFor="nouvelle-lettre">
              <input id="nouvelle-lettre" name="lettre" maxLength={1} required className="champ text-center font-code uppercase" />
            </Champ>
            <Champ label="Nom" htmlFor="nouveau-nom-cat">
              <input id="nouveau-nom-cat" name="nom" required className="champ" />
            </Champ>
            <div className="col-span-2">
              <Champ label="Priorité" htmlFor="nouvelle-priorite">
                <input id="nouvelle-priorite" name="priorite" inputMode="numeric" defaultValue={10} className="champ" />
              </Champ>
            </div>
          </Formulaire>
        </details>
      </section>
    </>
  );
}

function ChampsEvenement({
  prefixe = "",
  nom,
  date,
  type,
  prix,
  cartons,
}: {
  prefixe?: string;
  cartons?: number | null;
  nom?: string;
  date?: string | null;
  type?: string | null;
  prix?: number;
}) {
  return (
    <>
      <Champ label="Nom" htmlFor={`${prefixe}nom`}>
        <input id={`${prefixe}nom`} name="nom" required defaultValue={nom} placeholder="Loto de printemps 2027" className="champ" />
      </Champ>
      <Champ label="Date" htmlFor={`${prefixe}date`}>
        <input id={`${prefixe}date`} name="date" type="date" defaultValue={date ?? ""} className="champ" />
      </Champ>
      <Champ label="Type" aide="(facultatif)" htmlFor={`${prefixe}type`}>
        <input id={`${prefixe}type`} name="type" defaultValue={type ?? ""} placeholder="Loto et tombola" className="champ" />
      </Champ>
      <Champ label="Prix d'une enveloppe" aide="(en euros)" htmlFor={`${prefixe}prix`}>
        <input id={`${prefixe}prix`} name="prix" inputMode="decimal" required defaultValue={prix != null ? centimesVersSaisie(prix) : ""} className="champ" />
      </Champ>
      <Champ label="Cartons de loto disponibles" aide="(facultatif : la caisse affichera combien il en reste)" htmlFor={`${prefixe}cartons`}>
        <input id={`${prefixe}cartons`} name="cartons" inputMode="numeric" defaultValue={cartons ?? ""} className="champ" />
      </Champ>
    </>
  );
}

function ChampsFormule({ prefixe, nom, nb, prix, ordre }: { prefixe: string; nom?: string; nb?: number; prix?: number; ordre?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Champ label="Nom affiché" htmlFor={`${prefixe}-formule-nom`}>
          <input id={`${prefixe}-formule-nom`} name="nom" required defaultValue={nom} placeholder="Plaque de 6 cartons" className="champ" />
        </Champ>
      </div>
      <Champ label="Nombre de cartons" htmlFor={`${prefixe}-formule-nb`}>
        <input id={`${prefixe}-formule-nb`} name="nb_cartons" inputMode="numeric" required defaultValue={nb} className="champ" />
      </Champ>
      <Champ label="Prix" aide="(en euros)" htmlFor={`${prefixe}-formule-prix`}>
        <input id={`${prefixe}-formule-prix`} name="prix" inputMode="decimal" required defaultValue={prix != null ? centimesVersSaisie(prix) : ""} className="champ" />
      </Champ>
      <div className="col-span-2">
        <Champ label="Ordre à la caisse" htmlFor={`${prefixe}-formule-ordre`}>
          <input id={`${prefixe}-formule-ordre`} name="ordre" inputMode="numeric" defaultValue={ordre} className="champ" />
        </Champ>
      </div>
    </div>
  );
}
