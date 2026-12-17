import Link from "next/link";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import { BoutonRemerciement, FormulaireDonateur } from "./elements";

export const metadata = { title: "Donateurs" };

export default async function PageDonateurs({ searchParams }: PageProps<"/donateurs">) {
  await exigerBureau();
  const { evenement } = await lireContexte();
  const { vue } = await searchParams;
  const supabase = await creerClientServeur();

  const [{ data: donateurs }, { data: recompenses }] = await Promise.all([
    supabase.from("donateurs").select("id, nom, contact, telephone, email, adresse, notes").order("nom"),
    evenement
      ? supabase
          .from("recompenses")
          .select("id, nom, quantite, valeur_cents, jeu, donateur_id, remerciement_envoye")
          .eq("evenement_id", evenement.id)
          .not("donateur_id", "is", null)
          .order("nom")
      : Promise.resolve({ data: [] }),
  ]);

  type Don = { id: string; nom: string; quantite: number; valeur_cents: number | null; jeu: string; donateur_id: string | null; remerciement_envoye: boolean };
  const parDonateur = new Map<string, Don[]>();
  for (const r of (recompenses ?? []) as Don[]) {
    const liste = parDonateur.get(r.donateur_id!) ?? [];
    liste.push(r);
    parDonateur.set(r.donateur_id!, liste);
  }

  const aFaire = (id: string) => (parDonateur.get(id) ?? []).some((r) => !r.remerciement_envoye);
  const seulementAFaire = vue === "a_faire";
  const liste = (donateurs ?? []).filter((d) => !seulementAFaire || aFaire(d.id));
  const nbAFaire = (donateurs ?? []).filter((d) => aFaire(d.id)).length;

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Donateurs</h1>
      <p className="-mt-4 text-doux">Coordonnées visibles uniquement par le bureau.</p>

      <nav aria-label="Filtrer" className="flex flex-wrap gap-2">
        <Link href="/donateurs" aria-current={!seulementAFaire ? "page" : undefined} className="filtre">
          Tous <span className="ml-2 font-normal">{donateurs?.length ?? 0}</span>
        </Link>
        <Link href="/donateurs?vue=a_faire" aria-current={seulementAFaire ? "page" : undefined} className="filtre">
          Remerciements à faire <span className="ml-2 font-normal">{nbAFaire}</span>
        </Link>
      </nav>

      <details className="rounded-bouton bg-papier p-4">
        <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter un donateur</summary>
        <div className="mt-3">
          <FormulaireDonateur />
        </div>
      </details>

      {liste.length === 0 && <p className="rounded-bouton bg-papier p-4 text-doux">Aucun donateur dans cette liste.</p>}

      <ul className="flex flex-col gap-3">
        {liste.map((d) => {
          const dons = parDonateur.get(d.id) ?? [];
          const total = dons.reduce((n, r) => n + (r.valeur_cents ?? 0) * r.quantite, 0);
          const tousRemercies = dons.length > 0 && dons.every((r) => r.remerciement_envoye);
          return (
            <li key={d.id} className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold">{d.nom}</h2>
                {dons.length > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-sm font-bold ${tousRemercies ? "bg-ok-fond text-ok" : "bg-alerte-fond text-alerte"}`}>
                    {tousRemercies ? "remercié" : "remerciement à faire"}
                  </span>
                )}
              </div>
              {(d.contact || d.telephone || d.email) && (
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {d.contact && <span>{d.contact}</span>}
                  {d.telephone && (
                    <a href={`tel:${d.telephone}`} className="text-encre underline">
                      {d.telephone}
                    </a>
                  )}
                  {d.email && (
                    <a href={`mailto:${d.email}`} className="text-encre underline">
                      {d.email}
                    </a>
                  )}
                </p>
              )}
              {dons.length > 0 ? (
                <ul className="flex flex-col divide-y divide-trait">
                  {dons.map((r) => (
                    <li key={r.id} className="flex justify-between gap-3 py-1.5">
                      <Link href={`/recompenses/${r.id}`} className="underline">
                        {r.nom}
                        {r.quantite > 1 ? ` (x${r.quantite})` : ""}
                      </Link>
                      <span className="shrink-0 text-doux">
                        {r.jeu}
                        {r.valeur_cents != null ? `, ${centimesVersEuros(r.valeur_cents * r.quantite)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-doux">Aucun don pour l&apos;événement en cours.</p>
              )}
              {dons.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">Total : {centimesVersEuros(total) || "valeur non renseignée"}</span>
                  <BoutonRemerciement donateurId={d.id} envoye={tousRemercies} />
                </div>
              )}
              <details>
                <summary className="min-h-11 cursor-pointer content-center text-encre underline">Modifier les coordonnées</summary>
                <div className="mt-3">
                  <FormulaireDonateur donateur={d} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}
