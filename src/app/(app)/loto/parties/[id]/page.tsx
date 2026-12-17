import Link from "next/link";
import { notFound } from "next/navigation";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { lireLoto } from "@/lib/donnees-loto";
import { NOM_RANG, RANGS, titrePartie } from "@/lib/loto";
import { centimesVersEuros } from "@/lib/montants";
import { Champ, Formulaire } from "@/components/formulaire";
import { enregistrerPartie } from "../../actions";
import { ActionLot, AjoutLot, SuppressionPartie } from "./elements";

export const metadata = { title: "Partie" };

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

export default async function PagePartie({ params }: PageProps<"/loto/parties/[id]">) {
  const { id } = await params;
  const membre = await exigerMembre();
  const bureau = membre.role === "bureau";
  const { evenement } = await lireContexte();
  if (!evenement) notFound();
  const { parties, recompenses } = await lireLoto(evenement.id);
  const partie = parties.find((p) => p.id === id);
  if (!partie) notFound();

  const options = recompenses
    .filter((r) => r.libres > 0)
    .map((r) => ({ id: r.id, libelle: `${r.nom}${r.valeurCents != null ? ` (${centimesVersEuros(r.valeurCents)})` : ""}, ${r.libres} libre(s)` }));

  return (
    <>
      <Link href="/loto" className="min-h-11 content-center text-encre underline">
        Retour au loto
      </Link>
      <h1 className="text-2xl font-bold text-encre">
        {partie.numero}. {titrePartie(partie)}
      </h1>
      {partie.terminee && <p className="-mt-4 text-doux">Partie terminée.</p>}

      {RANGS.map((rang) => {
        const lots = partie.lots.filter((l) => l.rang === rang);
        return (
          <section key={rang} className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
            <h2 className="text-lg font-bold text-encre">{NOM_RANG[rang]}</h2>
            {lots.length === 0 ? (
              <p className="text-doux">Aucun lot.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-trait">
                {lots.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="flex flex-col">
                      <span className="font-bold">{l.nom}</span>
                      <span className="text-sm text-doux">
                        {l.valeurCents != null && centimesVersEuros(l.valeurCents)}
                        {l.remis && ` Remis à ${heure.format(new Date(l.remisLe!))}${l.gagnant ? `, gagnant : ${l.gagnant}` : ""}${l.remisPar ? ` (par ${l.remisPar})` : ""}`}
                      </span>
                    </span>
                    {bureau && <ActionLot lotId={l.id} remis={l.remis} />}
                  </li>
                ))}
              </ul>
            )}
            {bureau && <AjoutLot partieId={partie.id} rang={rang} options={options} />}
          </section>
        );
      })}

      {bureau && (
        <details className="rounded-bouton bg-papier p-4">
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Modifier la partie</summary>
          <div className="mt-3 flex flex-col gap-4">
            <Formulaire action={enregistrerPartie.bind(null, partie.id)}>
              <div className="grid grid-cols-[6rem_1fr] gap-3">
                <Champ label="Numéro" htmlFor="numero">
                  <input id="numero" name="numero" type="number" inputMode="numeric" min={1} required defaultValue={partie.numero} className="champ" />
                </Champ>
                <Champ label="Nom" aide="(facultatif)" htmlFor="nom-partie">
                  <input id="nom-partie" name="nom" defaultValue={partie.nom ?? ""} className="champ" />
                </Champ>
              </div>
            </Formulaire>
            <SuppressionPartie id={partie.id} />
          </div>
        </details>
      )}
    </>
  );
}
