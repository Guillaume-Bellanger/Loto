import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros } from "@/lib/montants";
import { enAlerte } from "@/lib/buvette";
import { bilanCartons, etatStockCartons } from "@/lib/loto";
import { texteParMode } from "@/lib/modes";
import { lireTout } from "@/lib/pagination";
import { calculerStatistiques } from "@/lib/statistiques";
import { creerClientServeur } from "@/lib/supabase/server";
import { SansEvenement } from "@/components/sans-evenement";

export const metadata = { title: "Tableau de bord" };

function Chiffre({ valeur, libelle, alerte, href }: { valeur: string | number; libelle: string; alerte?: boolean; href?: string }) {
  const contenu = (
    <>
      <span className={`font-code text-3xl font-bold ${alerte ? "text-alerte" : "text-encre"}`}>{valeur}</span>
      <span className="text-doux">{libelle}</span>
    </>
  );
  const classe = "flex flex-col gap-1 rounded-bouton bg-papier p-4";
  return href ? (
    <Link href={href} className={`${classe} active:bg-fond`}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

export default async function TableauDeBord() {
  const membre = await exigerMembre();
  const { evenement, categories } = await lireContexte();
  if (!evenement) return <SansEvenement bureau={membre.role === "bureau"} />;

  const supabase = await creerClientServeur();
  const [recompenses, enveloppes, ventes, lots, produits, arrivees, restants] = await Promise.all([
    lireTout((d, f) =>
      supabase
        .from("recompenses")
        .select("jeu, quantite, valeur_cents, categorie_id, collecte, donateur_id, remerciement_envoye")
        .eq("evenement_id", evenement.id)
        .range(d, f),
    ),
    lireTout((d, f) =>
      supabase.from("enveloppes").select("lettre, statut, recompenses(valeur_cents)").eq("evenement_id", evenement.id).range(d, f),
    ),
    // Le bureau voit toutes les ventes ; un bénévole, seulement les siennes (RLS).
    lireTout((d, f) =>
      supabase
        .from("ventes")
        .select("caisse, mode_paiement, total_cents, annulee, lignes_vente(nb_cartons)")
        .eq("evenement_id", evenement.id)
        .range(d, f),
    ),
    lireTout((d, f) => supabase.from("lots_partie").select("remis, parties!inner(evenement_id)").eq("parties.evenement_id", evenement.id).range(d, f)),
    supabase.from("produits").select("nom, stock, seuil_alerte, stock_prevu, actif").eq("evenement_id", evenement.id).then((r) => r.data ?? []),
    // Totaux du repas sans coordonnées, lisibles par tous les membres.
    supabase.rpc("liste_arrivees").then((r) => r.data ?? []),
    // Cartons sortis par toute l'équipe (un bénévole ne voit pas les ventes des autres).
    supabase.rpc("cartons_restants").then((r) => r.data?.[0] ?? null),
  ]);
  const stockCartons = etatStockCartons(restants?.stock, restants?.sortis ?? 0);
  const cartons = bilanCartons(ventes.filter((v) => v.caisse === "cartons"));
  const buvette = bilanCartons(ventes.filter((v) => v.caisse === "buvette"));
  const stockBas = produits.filter((p) => p.actif && enAlerte(p));
  const couverts = arrivees.reduce((n, r) => n + r.couverts, 0);
  const couvertsArrives = arrivees.filter((r) => r.arrive).reduce((n, r) => n + r.couverts, 0);
  const repasEncaisse = arrivees.filter((r) => r.paye).reduce((n, r) => n + r.montant_cents, 0);
  const repasAEncaisser = arrivees.filter((r) => !r.paye).reduce((n, r) => n + r.montant_cents, 0);
  const parMode = (b: ReturnType<typeof bilanCartons>) => texteParMode(b.parMode, b.offertCents, (c) => centimesVersEuros(c) || "0 €");
  const lotsRemis = lots.filter((l) => l.remis).length;

  const s = calculerStatistiques(
    recompenses,
    enveloppes.map((e) => ({ lettre: e.lettre, statut: e.statut, valeur_cents: e.recompenses?.valeur_cents ?? null })),
    categories,
  );
  const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Tableau de bord</h1>
      <p className="-mt-4 text-doux">{evenement.nom}</p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Récompenses</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Chiffre valeur={s.recompenses.tombola} libelle="pour la tombola" href="/recompenses?vue=tombola" />
          <Chiffre valeur={s.recompenses.loto} libelle="pour le loto" href="/recompenses?vue=loto" />
          <Chiffre valeur={centimesVersEuros(s.valeurTotaleCents) || "0 €"} libelle="de valeur estimée" />
          <Chiffre valeur={s.collecte.aRecuperer} libelle="à récupérer" alerte={s.collecte.aRecuperer > 0} href="/recompenses?vue=a_recuperer" />
          <Chiffre valeur={s.collecte.recues} libelle="reçues" />
          <Chiffre valeur={s.recompenses.aClasser} libelle="à classer" alerte={s.recompenses.aClasser > 0} href="/recompenses?vue=a_classer" />
          {membre.role === "bureau" && (
            <Chiffre valeur={s.remerciementsAFaire} libelle="dons à remercier" alerte={s.remerciementsAFaire > 0} href="/donateurs" />
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Loto</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Chiffre
            valeur={centimesVersEuros(cartons.totalCents) || "0 €"}
            libelle={membre.role === "bureau" ? "de cartons vendus" : "de cartons vendus par vous"}
            href="/cartons"
          />
          <Chiffre valeur={cartons.cartons} libelle={`cartons, en ${cartons.nbVentes} vente(s)`} />
          {stockCartons && (
            <Chiffre
              valeur={Math.max(0, stockCartons.reste)}
              libelle={`cartons restants sur ${stockCartons.stock}`}
              alerte={stockCartons.alerte}
              href="/cartons"
            />
          )}
          <Chiffre valeur={`${lotsRemis} / ${lots.length}`} libelle="lots du loto remis" href="/loto" />
        </div>
        {cartons.nbVentes > 0 && <p className="text-doux">{parMode(cartons)}</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Buvette et repas</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Chiffre
            valeur={centimesVersEuros(buvette.totalCents) || "0 €"}
            libelle={membre.role === "bureau" ? `de buvette, ${buvette.nbVentes} vente(s)` : `de buvette vendus par vous`}
            href="/buvette"
          />
          <Chiffre
            valeur={stockBas.length}
            libelle={stockBas.length ? `en stock bas : ${stockBas.map((p) => p.nom).join(", ")}` : "produit en stock bas"}
            alerte={stockBas.length > 0}
            href="/buvette/courses"
          />
          <Chiffre valeur={`${couvertsArrives} / ${couverts}`} libelle="couverts arrivés" href="/repas" />
          <Chiffre
            valeur={centimesVersEuros(repasEncaisse) || "0 €"}
            libelle={repasAEncaisser ? `de repas encaissés, ${centimesVersEuros(repasAEncaisser)} à encaisser` : "de repas encaissés"}
            alerte={repasAEncaisser > 0}
          />
        </div>
        {buvette.nbVentes > 0 && <p className="text-doux">Buvette : {parMode(buvette)}</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Enveloppes</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Chiffre valeur={s.enveloppes.total} libelle="au total" />
          <Chiffre
            valeur={s.enveloppes.aImprimer}
            libelle="à imprimer"
            alerte={s.enveloppes.aImprimer > 0}
            href={membre.role === "bureau" ? "/enveloppes/planche" : undefined}
          />
          <Chiffre valeur={s.enveloppes.remises} libelle="lots remis" />
          <Chiffre valeur={s.enveloppes.restantes} libelle="restant à remettre" />
        </div>
        <p className="text-doux">Valeur des lots déjà remis : {centimesVersEuros(s.valeurRemiseCents) || "0 €"}.</p>

        {s.parCategorie.length > 0 && (
          <ul className="flex flex-col gap-2">
            {s.parCategorie.map((l) => (
              <li key={l.lettre} className="flex items-center gap-3 rounded-bouton bg-papier p-3">
                <span className="ticket flex size-10 shrink-0 items-center justify-center font-code text-lg font-bold">{l.lettre}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex justify-between gap-2">
                    <span className="truncate font-bold">{l.nom}</span>
                    <span className="shrink-0 tabular-nums">
                      {l.remises} / {l.total} remis
                    </span>
                  </span>
                  <span
                    className="h-2.5 overflow-hidden rounded-full bg-fond"
                    role="progressbar"
                    aria-valuenow={pct(l.remises, l.total)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${l.nom} : ${pct(l.remises, l.total)} % remis`}
                  >
                    <span className="block h-full bg-ok" style={{ width: `${pct(l.remises, l.total)}%` }} />
                  </span>
                  <span className="text-sm text-doux">
                    {l.restantes} restant(s), {l.total - l.imprimees} à imprimer
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
