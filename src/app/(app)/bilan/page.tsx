import { Champ, Formulaire } from "@/components/formulaire";
import { SansEvenement } from "@/components/sans-evenement";
import { exigerBureau } from "@/lib/auth";
import { MODES, NOM_MODE } from "@/lib/bilan";
import { lireContexte } from "@/lib/contexte";
import { lireBilan } from "@/lib/donnees-bilan";
import { centimesVersEuros, centimesVersSaisie } from "@/lib/montants";
import { enregistrerFinDeSoiree } from "./actions";

export const metadata = { title: "Bilan" };

const euros = (c: number) => centimesVersEuros(c) || "0 €";

export default async function PageBilan() {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return <SansEvenement bureau />;
  const { bilan } = await lireBilan(evenement);
  const { lots } = bilan;

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Bilan</h1>
      <p className="-mt-4 text-doux">{evenement.nom}</p>

      <section className="ticket flex flex-col gap-1 p-5">
        <p className="font-bold">Recettes totales</p>
        <p className="font-code text-5xl font-bold text-encre">{euros(bilan.totalCents)}</p>
        <p className="text-sm">
          {MODES.filter((m) => m !== "helloasso" || bilan.parMode[m] > 0)
            .map((m) => `${NOM_MODE[m]} : ${euros(bilan.parMode[m])}`)
            .join(". ")}
          .{bilan.nonVentileCents > 0 && ` Sans mode de paiement connu : ${euros(bilan.nonVentileCents)}.`}
        </p>
        {bilan.offertCents > 0 && (
          <p className="text-sm">Offert (au prix de vente, non compté dans les recettes) : {euros(bilan.offertCents)}.</p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
        <h2 className="text-xl font-bold text-encre">Chiffres de fin de soirée</h2>
        <Formulaire action={enregistrerFinDeSoiree}>
          <Champ label="Enveloppes vendues" aide={`(à ${euros(evenement.prix_enveloppe_cents)} l'une)`} htmlFor="enveloppes">
            <input id="enveloppes" name="enveloppes" inputMode="numeric" defaultValue={evenement.enveloppes_vendues ?? ""} className="champ" />
          </Champ>
          <Champ label="Recettes du loto hors de l'app" aide="(en euros : seulement ce qui n'est pas passé par la caisse des cartons)" htmlFor="loto">
            <input
              id="loto"
              name="loto"
              inputMode="decimal"
              defaultValue={evenement.loto_hors_app_cents != null ? centimesVersSaisie(evenement.loto_hors_app_cents) : ""}
              className="champ"
            />
          </Champ>
        </Formulaire>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Recettes par source</h2>
        <ul className="flex flex-col gap-2">
          {bilan.sources.map((s) => (
            <li key={s.cle} className="flex flex-col gap-1 rounded-bouton bg-papier p-4">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{s.nom}</span>
                <span className="font-code text-2xl font-bold text-encre">{euros(s.totalCents)}</span>
              </p>
              <p className="text-sm text-doux">{s.detail}</p>
              {s.parMode && (s.totalCents > 0 || s.offertCents > 0) && (
                <p className="text-sm">
                  {[
                    ...MODES.filter((m) => s.parMode![m] > 0).map((m) => `${NOM_MODE[m]} : ${euros(s.parMode![m])}`),
                    ...(s.nonVentileCents > 0 ? [`Hors app : ${euros(s.nonVentileCents)}`] : []),
                    ...(s.offertCents > 0 ? [`Offert : ${euros(s.offertCents)}`] : []),
                  ].join(". ")}
                  .
                </p>
              )}
            </li>
          ))}
        </ul>
        {bilan.repasAEncaisserCents > 0 && (
          <p role="status" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
            Repas réservés pas encore payés : {euros(bilan.repasAEncaisserCents)} (non comptés dans le total).
          </p>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-bouton bg-papier p-4">
        <h2 className="text-xl font-bold text-encre">Lots distribués</h2>
        <p>
          Tombola : {lots.tombola.nombre} lot{lots.tombola.nombre > 1 ? "s" : ""}, {euros(lots.tombola.valeurCents)}.
        </p>
        <p>
          Loto : {lots.loto.nombre} lot{lots.loto.nombre > 1 ? "s" : ""}, {euros(lots.loto.valeurCents)}.
        </p>
        <p className="font-bold">Valeur totale distribuée : {euros(lots.valeurCents)}.</p>
        {lots.tombola.sansValeur + lots.loto.sansValeur > 0 && (
          <p className="text-sm text-doux">
            {lots.tombola.sansValeur + lots.loto.sansValeur} lot(s) sans valeur estimée ne sont pas comptés dans la valeur.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Exports pour le trésorier</h2>
        <p className="text-doux">Fichiers CSV (séparateur point-virgule), à ouvrir avec un tableur.</p>
        <div className="flex flex-col gap-2">
          <a href="/bilan/export?fichier=bilan" className="bouton" download>
            Bilan (recettes et lots)
          </a>
          <a href="/bilan/export?fichier=ventes" className="bouton bouton-secondaire" download>
            Détail des ventes (cartons et buvette)
          </a>
          <a href="/bilan/export?fichier=repas" className="bouton bouton-secondaire" download>
            Détail des repas
          </a>
        </div>
      </section>
    </>
  );
}
