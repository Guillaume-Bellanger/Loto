import Link from "next/link";
import { Champ, Formulaire } from "@/components/formulaire";
import { SansEvenement } from "@/components/sans-evenement";
import { exigerMembre } from "@/lib/auth";
import { CATEGORIES_PRODUIT, COULEUR_CATEGORIE, NOM_CATEGORIE_PRODUIT, enAlerte, listeCourses } from "@/lib/buvette";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros, centimesVersSaisie } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";
import { enregistrerProduit } from "./actions";
import { BoutonSupprimerProduit, Composition, FormulaireStock } from "./elements";

export const metadata = { title: "Buvette" };

type Produit = Tables<"produits">;

export default async function PageBuvette() {
  const membre = await exigerMembre();
  const bureau = membre.role === "bureau";
  const { evenement } = await lireContexte();
  if (!evenement) return <SansEvenement bureau={bureau} />;

  const supabase = await creerClientServeur();
  const [{ data: produits }, { data: compositions }] = await Promise.all([
    supabase.from("produits").select("*").eq("evenement_id", evenement.id).order("ordre").order("nom"),
    supabase.from("produit_composants").select("produit_id, composant_id, quantite, produits!produit_composants_produit_id_fkey!inner(evenement_id)").eq("produits.evenement_id", evenement.id),
  ]);
  const liste = produits ?? [];
  const parId = new Map(liste.map((p) => [p.id, p]));
  const composes = new Set((compositions ?? []).map((c) => c.produit_id));
  const composantsDe = (id: string) =>
    (compositions ?? [])
      .filter((c) => c.produit_id === id)
      .map((c) => ({ id: c.composant_id, nom: parId.get(c.composant_id)?.nom ?? "?", quantite: c.quantite }));
  const alertes = liste.filter((p) => p.actif && enAlerte(p));
  const aRacheter = listeCourses(liste.filter((p) => p.actif && !composes.has(p.id))).length;

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Buvette</h1>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/buvette/caisse" className="bouton">
          Ouvrir la caisse
        </Link>
        <Link href="/buvette/courses" className="bouton bouton-secondaire">
          Liste de courses{aRacheter ? ` (${aRacheter})` : ""}
        </Link>
      </div>

      {alertes.length > 0 && (
        <p role="status" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          Stock bas : {alertes.map((p) => `${p.nom} (${p.stock})`).join(", ")}.
        </p>
      )}

      {liste.length === 0 && <p className="rounded-bouton bg-papier p-4">Aucun produit. {bureau ? "Ajoutez-en un ci-dessous." : "Le bureau les ajoute."}</p>}

      {CATEGORIES_PRODUIT.map((cat) => {
        const duGroupe = liste.filter((p) => p.categorie === cat);
        if (!duGroupe.length) return null;
        return (
          <section key={cat} className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold text-encre">
              <span className={`size-4 rounded-full ${COULEUR_CATEGORIE[cat].fond}`} aria-hidden />
              {NOM_CATEGORIE_PRODUIT[cat]}
            </h2>
            <ul className="flex flex-col gap-2">
              {duGroupe.map((p) => (
                <li key={p.id} className={`rounded-bouton border-l-8 bg-papier p-3 ${COULEUR_CATEGORIE[cat].bord}`}>
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                      <span className={`flex-1 font-bold ${p.actif ? "" : "text-doux line-through"}`}>{p.nom}</span>
                      <span className="font-code">{centimesVersEuros(p.prix_cents)}</span>
                      <span className={`w-24 text-right text-sm ${enAlerte(p) ? "font-bold text-alerte" : "text-doux"}`}>
                        {composes.has(p.id) ? "composé" : p.stock == null ? "stock libre" : `stock ${p.stock}`}
                      </span>
                    </summary>
                    <div className="mt-3 flex flex-col gap-4">
                      {!composes.has(p.id) && (
                        <div className="flex flex-col gap-1">
                          <p className="text-sm text-doux">
                            Seuil d&apos;alerte : {p.seuil_alerte ?? "aucun"}. Stock prévu : {p.stock_prevu ?? "aucun"}.
                          </p>
                          <FormulaireStock produitId={p.id} nom={p.nom} />
                        </div>
                      )}
                      {bureau && (
                        <>
                          <Composition
                            produitId={p.id}
                            composants={composantsDe(p.id)}
                            options={liste.filter((o) => o.id !== p.id && !composes.has(o.id)).map((o) => ({ id: o.id, nom: o.nom }))}
                          />
                          <Formulaire action={enregistrerProduit} className="flex flex-col gap-3 border-t-2 border-trait pt-3">
                            <input type="hidden" name="id" value={p.id} />
                            <ChampsProduit p={p} />
                            <label className="flex min-h-11 items-center gap-3 font-bold">
                              <input type="checkbox" name="actif" defaultChecked={p.actif} className="size-6" />
                              Proposé à la caisse
                            </label>
                          </Formulaire>
                          <BoutonSupprimerProduit id={p.id} nom={p.nom} />
                        </>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {bureau && (
        <details className="rounded-bouton bg-papier p-4" open={liste.length === 0}>
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter un produit</summary>
          <Formulaire action={enregistrerProduit} libelle="Ajouter le produit" className="mt-3 flex flex-col gap-3">
            <ChampsProduit nouveau />
          </Formulaire>
        </details>
      )}
    </>
  );
}

function ChampsProduit({ p, nouveau }: { p?: Produit; nouveau?: boolean }) {
  const id = p?.id ?? "nouveau";
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Champ label="Nom" htmlFor={`${id}-nom`}>
          <input id={`${id}-nom`} name="nom" required defaultValue={p?.nom} placeholder="Coca 33 cl" className="champ" />
        </Champ>
      </div>
      <Champ label="Catégorie" htmlFor={`${id}-cat`}>
        <select id={`${id}-cat`} name="categorie" defaultValue={p?.categorie ?? "boissons"} className="champ">
          {CATEGORIES_PRODUIT.map((c) => (
            <option key={c} value={c}>
              {NOM_CATEGORIE_PRODUIT[c]}
            </option>
          ))}
        </select>
      </Champ>
      <Champ label="Prix" aide="(euros)" htmlFor={`${id}-prix`}>
        <input id={`${id}-prix`} name="prix" inputMode="decimal" required defaultValue={p ? centimesVersSaisie(p.prix_cents) : ""} className="champ" />
      </Champ>
      <Champ label="Seuil d'alerte" aide="(facultatif)" htmlFor={`${id}-seuil`}>
        <input id={`${id}-seuil`} name="seuil" inputMode="numeric" defaultValue={p?.seuil_alerte ?? ""} className="champ" />
      </Champ>
      <Champ label="Stock prévu" aide="(facultatif)" htmlFor={`${id}-prevu`}>
        <input id={`${id}-prevu`} name="prevu" inputMode="numeric" defaultValue={p?.stock_prevu ?? ""} className="champ" />
      </Champ>
      {nouveau && (
        <Champ label="Stock de départ" aide="(vide : non suivi)" htmlFor={`${id}-stock`}>
          <input id={`${id}-stock`} name="stock" inputMode="numeric" className="champ" />
        </Champ>
      )}
      <Champ label="Ordre" htmlFor={`${id}-ordre`}>
        <input id={`${id}-ordre`} name="ordre" inputMode="numeric" defaultValue={p?.ordre ?? 0} className="champ" />
      </Champ>
    </div>
  );
}
