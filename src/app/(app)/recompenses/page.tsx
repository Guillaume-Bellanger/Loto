import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros } from "@/lib/montants";
import { lireTout } from "@/lib/pagination";
import { creerClientServeur } from "@/lib/supabase/server";
import { normaliserTexte } from "@/lib/texte";
import { SansEvenement } from "@/components/sans-evenement";

export const metadata = { title: "Récompenses" };

const VUES = [
  { id: "tombola", titre: "Tombola" },
  { id: "loto", titre: "Loto" },
  { id: "a_recuperer", titre: "À récupérer" },
  { id: "a_classer", titre: "À classer" },
] as const;
type Vue = (typeof VUES)[number]["id"];

export default async function PageRecompenses({ searchParams }: PageProps<"/recompenses">) {
  const membre = await exigerMembre();
  const { evenement, categories } = await lireContexte();
  const sp = await searchParams;
  if (!evenement) return <SansEvenement bureau={membre.role === "bureau"} />;

  const vue: Vue = VUES.some((v) => v.id === sp.vue) ? (sp.vue as Vue) : "tombola";
  const recherche = typeof sp.q === "string" ? sp.q : "";
  const supabase = await creerClientServeur();

  const recompenses = await lireTout((debut, fin) =>
    supabase
      .from("recompenses")
      .select("id, nom, quantite, valeur_cents, jeu, categorie_id, collecte")
      .eq("evenement_id", evenement.id)
      .order("cree_le", { ascending: false })
      .range(debut, fin),
  );

  const parCategorie = new Map(categories.map((c) => [c.id, c]));
  const filtres = {
    tombola: (r: (typeof recompenses)[number]) => r.jeu === "tombola",
    loto: (r: (typeof recompenses)[number]) => r.jeu === "loto",
    a_recuperer: (r: (typeof recompenses)[number]) => r.collecte === "a_recuperer",
    a_classer: (r: (typeof recompenses)[number]) => r.categorie_id === null,
  };
  const motsRecherche = normaliserTexte(recherche);
  const liste = recompenses
    .filter(filtres[vue])
    .filter((r) => !motsRecherche || normaliserTexte(r.nom).includes(motsRecherche));

  const lien = (v: Vue) => `/recompenses?vue=${v}${recherche ? `&q=${encodeURIComponent(recherche)}` : ""}`;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-encre">Récompenses</h1>
        {membre.role === "bureau" && (
          <Link href="/recompenses/import" className="min-h-11 content-center text-encre underline">
            Importer un CSV
          </Link>
        )}
      </div>

      {typeof sp.ok === "string" && (
        <p role="status" className="rounded-bouton bg-ok-fond p-3 font-bold text-ok">
          « {sp.ok} » enregistrée.
        </p>
      )}

      <Link href={`/recompenses/nouvelle${vue === "loto" ? "?jeu=loto" : ""}`} className="bouton">
        Ajouter une récompense
      </Link>

      <nav aria-label="Filtrer" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {VUES.map((v) => {
          const n = recompenses.filter(filtres[v.id]).length;
          return (
            <Link
              key={v.id}
              href={lien(v.id)}
              aria-current={vue === v.id ? "page" : undefined}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 border-trait bg-papier px-4 font-bold aria-[current=page]:border-encre aria-[current=page]:bg-encre aria-[current=page]:text-papier"
            >
              {v.titre}
              <span className="font-normal">{n}</span>
            </Link>
          );
        })}
      </nav>

      <form className="flex gap-2" role="search">
        <input type="hidden" name="vue" value={vue} />
        <input name="q" type="search" defaultValue={recherche} placeholder="Rechercher un nom" aria-label="Rechercher" className="champ" />
        <button type="submit" className="bouton bouton-secondaire shrink-0">
          Chercher
        </button>
      </form>

      {liste.length === 0 ? (
        <p className="rounded-bouton bg-papier p-4 text-doux">
          {recherche ? "Aucune récompense ne correspond à la recherche." : "Aucune récompense ici pour l'instant."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {liste.map((r) => {
            const c = r.categorie_id ? parCategorie.get(r.categorie_id) : undefined;
            return (
              <li key={r.id}>
                <Link href={`/recompenses/${r.id}`} className="flex min-h-16 items-center gap-3 rounded-bouton bg-papier p-3 active:bg-fond">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center font-code text-xl font-bold ${c ? "ticket" : "rounded-lg border-2 border-dashed border-alerte text-alerte"}`}
                    aria-label={c ? `Catégorie ${c.nom}` : "À classer"}
                  >
                    {c?.lettre ?? "?"}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-bold">{r.nom}</span>
                    <span className="text-doux">
                      {r.quantite > 1 ? `${r.quantite} exemplaires` : "1 exemplaire"}
                      {r.valeur_cents != null && `, ${centimesVersEuros(r.valeur_cents)} pièce`}
                    </span>
                  </span>
                  {r.collecte === "a_recuperer" && <span className="shrink-0 rounded-full bg-alerte-fond px-2 py-0.5 text-sm font-bold text-alerte">à récupérer</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
