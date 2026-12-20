import Link from "next/link";
import { notFound } from "next/navigation";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersSaisie } from "@/lib/montants";
import { urlsPhotos } from "@/lib/photos";
import { creerClientServeur } from "@/lib/supabase/server";
import { FormulaireRecompense } from "../formulaire-recompense";
import { BoutonSuppression } from "./suppression";

export const metadata = { title: "Récompense" };

const STATUTS = { creee: "à imprimer", imprimee: "imprimée", remise: "remise" } as const;

export default async function FicheRecompense({ params }: PageProps<"/recompenses/[id]">) {
  const { id } = await params;
  const membre = await exigerMembre();
  const bureau = membre.role === "bureau";
  const { categories, seuilSuperLotCents } = await lireContexte();
  const supabase = await creerClientServeur();

  const { data: r } = await supabase.from("recompenses").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();

  const [{ data: enveloppes }, { data: donateurs }, photos] = await Promise.all([
    supabase.from("enveloppes").select("code, statut, remise_le, remise_par_nom").eq("recompense_id", id).order("lettre").order("numero"),
    bureau ? supabase.from("donateurs").select("id, nom").order("nom") : Promise.resolve({ data: [] }),
    urlsPhotos([r.photo_path]),
  ]);

  const compte = { creee: 0, imprimee: 0, remise: 0 };
  for (const e of enveloppes ?? []) compte[e.statut]++;

  return (
    <>
      <Link href="/recompenses" className="min-h-11 content-center text-encre underline">
        Retour aux récompenses
      </Link>
      <h1 className="text-2xl font-bold text-encre">{r.nom}</h1>

      {r.jeu === "tombola" && (
        <section className="flex flex-col gap-2 rounded-bouton bg-papier p-4">
          <h2 className="text-lg font-bold text-encre">Enveloppes</h2>
          {(enveloppes ?? []).length === 0 ? (
            <p className="text-doux">Aucune enveloppe : choisissez une catégorie pour les créer.</p>
          ) : (
            <p>
              {enveloppes!.length} au total : {compte.creee} à imprimer, {compte.imprimee} imprimée(s), {compte.remise} remise(s).
            </p>
          )}
          {bureau && (enveloppes ?? []).length > 0 && (
            <Link href={`/enveloppes/planche?filtre=toutes&recompense=${r.id}`} className="bouton bouton-secondaire">
              Imprimer les papiers de cette récompense
            </Link>
          )}
          {bureau && (enveloppes ?? []).length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {enveloppes!.map((e) => (
                <li key={e.code} className={`rounded-lg px-2 py-1 font-code ${e.statut === "remise" ? "bg-ok-fond text-ok" : "bg-fond"}`} title={STATUTS[e.statut]}>
                  {e.code}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <FormulaireRecompense
        valeurs={{
          id: r.id,
          nom: r.nom,
          valeur: centimesVersSaisie(r.valeur_cents),
          quantite: r.quantite,
          jeu: r.jeu,
          categorieId: r.categorie_id,
          categorieForcee: r.categorie_forcee,
          collecte: r.collecte,
          notes: r.notes ?? "",
          photoPath: r.photo_path,
          photoUrl: r.photo_path ? (photos.get(r.photo_path) ?? null) : null,
          donateurId: r.donateur_id,
          remerciement: r.remerciement_envoye,
        }}
        evenementId={r.evenement_id}
        categories={categories}
        seuilSuperLotCents={seuilSuperLotCents}
        bureau={bureau}
        donateurs={donateurs ?? []}
      />

      {bureau && <BoutonSuppression id={r.id} />}
    </>
  );
}
