import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { lireLoto } from "@/lib/donnees-loto";
import { NOM_RANG, RANGS, prochainePartie, titrePartie } from "@/lib/loto";
import { centimesVersEuros } from "@/lib/montants";
import { Champ, Formulaire } from "@/components/formulaire";
import { SansEvenement } from "@/components/sans-evenement";
import { enregistrerPartie } from "./actions";

export const metadata = { title: "Loto" };

export default async function PageLoto() {
  const membre = await exigerMembre();
  const bureau = membre.role === "bureau";
  const { evenement } = await lireContexte();
  if (!evenement) return <SansEvenement bureau={bureau} />;

  const { parties, recompenses } = await lireLoto(evenement.id);
  const prochaine = prochainePartie(parties);
  const libres = recompenses.filter((r) => r.libres > 0);
  const numeroSuivant = Math.max(0, ...parties.map((p) => p.numero)) + 1;

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Loto</h1>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/loto/direct" className="bouton">
          {prochaine ? `Jour J : ${titrePartie(prochaine)}` : "Jour J : prochaine partie"}
        </Link>
        <Link href="/cartons" className="bouton bouton-secondaire">
          Vente des cartons
        </Link>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-encre">Parties</h2>
          {bureau && parties.length > 0 && (
            <Link href="/loto/programme" className="min-h-11 content-center text-encre underline">
              Imprimer le programme
            </Link>
          )}
        </div>
        {parties.length === 0 ? (
          <p className="rounded-bouton bg-papier p-4 text-doux">Aucune partie pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {parties.map((p) => (
              <li key={p.id}>
                <Link href={`/loto/parties/${p.id}`} className={`flex min-h-16 flex-col gap-1 rounded-bouton bg-papier p-3 active:bg-fond ${p.terminee ? "opacity-60" : ""}`}>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-bold">
                      {p.numero}. {titrePartie(p)}
                    </span>
                    <span className="shrink-0 text-sm text-doux">{p.terminee ? "terminée" : `${p.lots.length} lot(s)`}</span>
                  </span>
                  <span className="text-sm text-doux">
                    {RANGS.map((r) => {
                      const n = p.lots.filter((l) => l.rang === r);
                      return `${NOM_RANG[r]} : ${n.length ? n.map((l) => l.nom).join(", ") : "à définir"}`;
                    }).join(". ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {bureau && (
          <details className="rounded-bouton bg-papier p-4" open={parties.length === 0}>
            <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter une partie</summary>
            <Formulaire action={enregistrerPartie.bind(null, null)} libelle="Créer la partie" className="mt-3 flex flex-col gap-3">
              <div className="grid grid-cols-[6rem_1fr] gap-3">
                <Champ label="Numéro" htmlFor="numero">
                  <input id="numero" name="numero" type="number" inputMode="numeric" min={1} required defaultValue={numeroSuivant} className="champ" />
                </Champ>
                <Champ label="Nom" aide="(facultatif)" htmlFor="nom-partie">
                  <input id="nom-partie" name="nom" placeholder="Partie enfants" className="champ" />
                </Champ>
              </div>
            </Formulaire>
          </details>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Lots du loto pas encore affectés</h2>
        {recompenses.length === 0 ? (
          <p className="rounded-bouton bg-papier p-4 text-doux">
            Aucune récompense « loto ». Ajoutez-en dans{" "}
            <Link href="/recompenses/nouvelle?jeu=loto" className="underline">
              Récompenses
            </Link>
            .
          </p>
        ) : libres.length === 0 ? (
          <p className="rounded-bouton bg-ok-fond p-4 font-bold text-ok">Tous les lots du loto sont affectés à une partie.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-trait rounded-bouton bg-papier px-4">
            {libres.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 py-2">
                <span>{r.nom}</span>
                <span className="shrink-0 text-doux">
                  {r.libres} libre(s){r.valeurCents != null ? `, ${centimesVersEuros(r.valeurCents)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
