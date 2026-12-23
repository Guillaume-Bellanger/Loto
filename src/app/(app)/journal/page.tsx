import Link from "next/link";
import { SansEvenement } from "@/components/sans-evenement";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { NOM_SOURCE, SOURCES_JOURNAL, construireJournal, type SourceJournal } from "@/lib/journal";
import { MODES_ENCAISSES, NOM_MODE, texteParMode, type Mode } from "@/lib/modes";
import { centimesVersEuros } from "@/lib/montants";
import { lireTout } from "@/lib/pagination";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Journal" };

const MODES_FILTRE: Mode[] = [...MODES_ENCAISSES, "offert"];
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const jour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const euros = (c: number) => centimesVersEuros(c) || "0 €";
const COULEUR_SOURCE: Record<SourceJournal, string> = {
  cartons: "border-encre",
  buvette: "border-boissons",
  repas: "border-repas",
};

export default async function PageJournal({ searchParams }: PageProps<"/journal">) {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return <SansEvenement bureau />;
  const sp = await searchParams;
  const source = SOURCES_JOURNAL.find((s) => s === sp.source);
  const mode = MODES_FILTRE.find((m) => m === sp.mode);

  const supabase = await creerClientServeur();
  const [ventes, repas] = await Promise.all([
    lireTout((d, f) =>
      supabase
        .from("ventes")
        .select(
          "id, caisse, mode_paiement, total_cents, vendu_le, cree_par_nom, annulee, annulee_le, annulateur:profils!ventes_annulee_par_fkey(nom), lignes_vente(libelle, quantite)",
        )
        .eq("evenement_id", evenement.id)
        .order("vendu_le")
        .range(d, f),
    ),
    lireTout((d, f) =>
      supabase
        .from("reservations")
        .select("id, nom, couverts, montant_cents, paye, mode_paiement, paye_le, paye_par_nom")
        .eq("evenement_id", evenement.id)
        .eq("paye", true)
        .order("paye_le")
        .range(d, f),
    ),
  ]);
  const journal = construireJournal(ventes, repas, { source, mode });

  const lien = (s: SourceJournal | undefined, m: Mode | undefined) => {
    const p = new URLSearchParams();
    if (s) p.set("source", s);
    if (m) p.set("mode", m);
    const q = p.toString();
    return q ? `/journal?${q}` : "/journal";
  };
  const pastille =
    "flex min-h-11 shrink-0 items-center rounded-full border-2 border-trait bg-papier px-4 font-bold aria-[current=page]:border-encre aria-[current=page]:bg-encre aria-[current=page]:text-papier";

  // Titre de jour au premier élément de chaque journée.
  const lignes = journal.entrees.map((e, i) => {
    const j = jour.format(new Date(e.quand));
    return { ...e, jour: j, nouveauJour: i === 0 || j !== jour.format(new Date(journal.entrees[i - 1].quand)) };
  });

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Journal</h1>
      <p className="-mt-4 text-doux">{evenement.nom} : toutes les ventes et les repas payés, dans l&apos;ordre.</p>

      <nav aria-label="Filtrer par caisse" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link href={lien(undefined, mode)} aria-current={!source ? "page" : undefined} className={pastille}>
          Tout
        </Link>
        {SOURCES_JOURNAL.map((s) => (
          <Link key={s} href={lien(s, mode)} aria-current={source === s ? "page" : undefined} className={pastille}>
            {NOM_SOURCE[s]}
          </Link>
        ))}
      </nav>
      <nav aria-label="Filtrer par mode de paiement" className="-mx-4 -mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link href={lien(source, undefined)} aria-current={!mode ? "page" : undefined} className={pastille}>
          Tous paiements
        </Link>
        {MODES_FILTRE.map((m) => (
          <Link key={m} href={lien(source, m)} aria-current={mode === m ? "page" : undefined} className={pastille}>
            {NOM_MODE[m]}
          </Link>
        ))}
      </nav>

      <section className="ticket flex flex-col gap-1 p-5" aria-label="Totaux">
        <p className="font-bold">
          {journal.nb} opération{journal.nb > 1 ? "s" : ""}
          {journal.nbAnnulees > 0 && `, plus ${journal.nbAnnulees} annulée${journal.nbAnnulees > 1 ? "s" : ""}`}
        </p>
        <p className="font-code text-4xl font-bold text-encre">{euros(journal.totalCents)}</p>
        <p className="text-sm">{texteParMode(journal.parMode, journal.offertCents, euros)}</p>
      </section>

      {journal.entrees.length === 0 ? (
        <p className="rounded-bouton bg-papier p-4">Aucune opération pour ces filtres.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {lignes.map((e) => {
            const quand = new Date(e.quand);
            return (
              <li key={`${e.source}-${e.id}`} className="flex flex-col gap-2">
                {e.nouveauJour && <p className="mt-2 font-bold text-doux first-letter:uppercase">{e.jour}</p>}
                <div
                  className={`flex gap-3 rounded-bouton border-l-[8px] bg-papier p-3 ${COULEUR_SOURCE[e.source]} ${e.annulee ? "opacity-60" : ""}`}
                >
                  <span className="font-code font-bold">{heure.format(quand)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`font-bold ${e.annulee ? "line-through" : ""}`}>{e.description}</span>
                    <span className="text-sm text-doux">
                      {NOM_SOURCE[e.source]}
                      {e.par && `, par ${e.par}`}
                      {e.annulee && `, annulée${e.annulation ? ` par ${e.annulation}` : ""}`}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={`block font-code font-bold ${e.annulee ? "line-through" : ""}`}>{euros(e.montantCents)}</span>
                    <span className={`text-sm ${e.mode === "offert" ? "font-bold text-alerte" : "text-doux"}`}>{NOM_MODE[e.mode]}</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <a href="/bilan/export?fichier=ventes" className="bouton bouton-secondaire" download>
        Exporter le détail des ventes (tableur)
      </a>
    </>
  );
}
