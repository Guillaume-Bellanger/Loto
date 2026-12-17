import Link from "next/link";
import { lireContexte } from "@/lib/contexte";
import { lireTout } from "@/lib/pagination";
import { qrSvg } from "@/lib/qr";
import { creerClientServeur } from "@/lib/supabase/server";
import { BarreImpression } from "../barre";

export const metadata = { title: "Planche à imprimer" };

const PAR_PAGE = 24; // 3 colonnes x 8 lignes

export default async function Planche({ searchParams }: PageProps<"/enveloppes/planche">) {
  const sp = await searchParams;
  const { evenement, categories } = await lireContexte();
  if (!evenement) return <p className="p-4">Aucun événement en cours.</p>;

  const filtre = sp.filtre === "toutes" ? "toutes" : "a_imprimer";
  const lettre = typeof sp.lettre === "string" && /^[A-Z]$/.test(sp.lettre) ? sp.lettre : null;
  const recompense = typeof sp.recompense === "string" ? sp.recompense : null;

  const supabase = await creerClientServeur();
  const enveloppes = await lireTout((debut, fin) => {
    let q = supabase.from("enveloppes").select("id, code").eq("evenement_id", evenement.id);
    if (filtre === "a_imprimer") q = q.eq("statut", "creee");
    if (lettre) q = q.eq("lettre", lettre);
    if (recompense) q = q.eq("recompense_id", recompense);
    return q.order("lettre").order("numero").range(debut, fin);
  });

  const qrs = await Promise.all(enveloppes.map((e) => qrSvg(e.code ?? "")));
  const pages: number[][] = [];
  for (let i = 0; i < enveloppes.length; i += PAR_PAGE) pages.push(enveloppes.slice(i, i + PAR_PAGE).map((_, j) => i + j));

  const lien = (params: Record<string, string | null>) => {
    const u = new URLSearchParams();
    const tout = { filtre, lettre, recompense, ...params };
    for (const [k, v] of Object.entries(tout)) if (v) u.set(k, v);
    return `/enveloppes/planche?${u}`;
  };

  return (
    <>
      <BarreImpression ids={enveloppes.map((e) => e.id)} aMarquer={filtre === "a_imprimer"}>
        <h1 className="text-2xl font-bold text-encre">Planche à imprimer</h1>
        <nav aria-label="Filtres" className="flex flex-wrap gap-2">
          <Link href={lien({ filtre: "a_imprimer" })} aria-current={filtre === "a_imprimer" ? "page" : undefined} className="filtre">
            Pas encore imprimées
          </Link>
          <Link href={lien({ filtre: "toutes" })} aria-current={filtre === "toutes" ? "page" : undefined} className="filtre">
            Toutes (réimpression)
          </Link>
        </nav>
        <nav aria-label="Catégorie" className="flex flex-wrap gap-2">
          <Link href={lien({ lettre: null })} aria-current={!lettre ? "page" : undefined} className="filtre">
            Toutes catégories
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={lien({ lettre: c.lettre })} aria-current={lettre === c.lettre ? "page" : undefined} className="filtre font-code">
              {c.lettre}
            </Link>
          ))}
        </nav>
        {recompense && (
          <p>
            Sélection : une seule récompense.{" "}
            <Link href={lien({ recompense: null })} className="underline">
              Tout afficher
            </Link>
          </p>
        )}
        <p>
          <strong>{enveloppes.length}</strong> papier(s), {pages.length} page(s) A4. Imprimez à 100 % (sans « ajuster à la page »),
          découpez le long des pointillés, puis marquez les enveloppes comme imprimées.
        </p>
      </BarreImpression>

      {enveloppes.length === 0 ? (
        <p className="p-4 print:hidden">Aucune enveloppe à imprimer avec ces filtres.</p>
      ) : (
        <div className="planche-pages">
          {pages.map((indices, n) => (
            <section key={n} className="planche" aria-label={`Page ${n + 1}`}>
              {indices.map((i) => (
                <article key={enveloppes[i].id} className="papier">
                  <div className="papier-qr" dangerouslySetInnerHTML={{ __html: qrs[i] }} />
                  <div className="papier-texte">
                    <p className="papier-code">{enveloppes[i].code}</p>
                    <p className="papier-evenement">{evenement.nom}</p>
                    <p className="papier-consigne">Gagnant ! Présentez ce papier au stand.</p>
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
