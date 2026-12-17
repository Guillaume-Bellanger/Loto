import Link from "next/link";
import { BoutonImprimer } from "@/components/bouton-imprimer";
import { NOM_CATEGORIE_PRODUIT, listeCourses } from "@/lib/buvette";
import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Liste de courses" };

export default async function PageCourses() {
  const { evenement } = await lireContexte();
  const supabase = await creerClientServeur();
  const [{ data: produits }, { data: compositions }] = evenement
    ? await Promise.all([
        supabase.from("produits").select("id, nom, categorie, stock, seuil_alerte, stock_prevu").eq("evenement_id", evenement.id).eq("actif", true),
        supabase.from("produit_composants").select("produit_id"),
      ])
    : [{ data: [] }, { data: [] }];
  const composes = new Set((compositions ?? []).map((c) => c.produit_id));
  const lignes = listeCourses((produits ?? []).filter((p) => !composes.has(p.id)));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 print:p-0">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/buvette" className="min-h-11 content-center text-encre underline">
          Retour à la buvette
        </Link>
        <span className="flex-1" />
        {lignes.length > 0 && <BoutonImprimer />}
      </div>
      <h1 className="text-2xl font-bold text-encre">Liste de courses{evenement ? `, ${evenement.nom}` : ""}</h1>
      <p className="text-doux print:hidden">
        Un produit apparaît quand son stock atteint le seuil d&apos;alerte (sans seuil : dès qu&apos;il passe sous le stock prévu).
        La quantité proposée ramène au stock prévu. Après les courses, saisissez les entrées dans Buvette.
      </p>
      {lignes.length === 0 ? (
        <p className="rounded-bouton bg-papier p-4">Rien à racheter pour l&apos;instant.</p>
      ) : (
        <ul className="flex flex-col divide-y-2 divide-trait rounded-bouton bg-papier">
          {lignes.map(({ produit, quantite }) => (
            <li key={produit.id} className="flex items-center gap-3 p-3">
              <input type="checkbox" aria-label={`${produit.nom} acheté`} className="size-6 shrink-0" />
              <span className="flex flex-1 flex-col">
                <span className="font-bold">{produit.nom}</span>
                <span className="text-sm text-doux">
                  {NOM_CATEGORIE_PRODUIT[produit.categorie]}, stock actuel : {produit.stock ?? "non suivi"}
                </span>
              </span>
              <span className="font-code text-xl font-bold">{quantite > 0 ? quantite : "à voir"}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
