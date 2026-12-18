import { lireContexte } from "@/lib/contexte";
import { lireLoto } from "@/lib/donnees-loto";
import { NOM_RANG, RANGS, titrePartie } from "@/lib/loto";
import { BarreImpression } from "../../enveloppes/barre";

export const metadata = { title: "Programme du loto" };

export default async function Programme() {
  const { evenement } = await lireContexte();
  if (!evenement) return <p className="p-4">Aucun événement en cours.</p>;
  const { parties } = await lireLoto(evenement.id);

  return (
    <>
      <BarreImpression ids={[]} aMarquer={false}>
        <h1 className="text-2xl font-bold text-encre">Programme du loto</h1>
        <p>Une feuille à afficher ou à donner à l&apos;animateur.</p>
      </BarreImpression>
      <article className="programme mx-auto w-full max-w-3xl p-6 print:p-0">
        <h2 className="mb-1 text-3xl font-bold">{evenement.nom}</h2>
        <p className="mb-6 text-lg">
          Programme des parties
          {evenement.date_evenement ? `, ${new Date(evenement.date_evenement).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` : ""}
        </p>
        {parties.length === 0 && <p>Aucune partie.</p>}
        <ol className="flex flex-col gap-5">
          {parties.map((p) => (
            <li key={p.id} className="break-inside-avoid border-t-2 border-black pt-3">
              <h3 className="text-xl font-bold">
                {p.numero}. {titrePartie(p)}
              </h3>
              <dl className="mt-2 grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1">
                {RANGS.map((r) => {
                  const lots = p.lots.filter((l) => l.rang === r);
                  return (
                    <div key={r} className="contents">
                      <dt className="font-bold">{NOM_RANG[r]}</dt>
                      <dd>{lots.length ? lots.map((l) => l.nom).join(", ") : "à définir"}</dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          ))}
        </ol>
      </article>
    </>
  );
}
