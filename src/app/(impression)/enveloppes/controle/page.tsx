import { lireContexte } from "@/lib/contexte";
import { lireTout } from "@/lib/pagination";
import { creerClientServeur } from "@/lib/supabase/server";
import { BarreImpression } from "../barre";

export const metadata = { title: "Liste de contrôle" };

const STATUTS = { creee: "à imprimer", imprimee: "imprimée", remise: "remise" } as const;

export default async function Controle() {
  const { evenement, categories } = await lireContexte();
  if (!evenement) return <p className="p-4">Aucun événement en cours.</p>;
  const supabase = await creerClientServeur();
  const enveloppes = await lireTout((debut, fin) =>
    supabase
      .from("enveloppes")
      .select("id, code, lettre, statut, remise_par_nom, recompenses(nom)")
      .eq("evenement_id", evenement.id)
      .order("lettre")
      .order("numero")
      .range(debut, fin),
  );
  const nomCategorie = new Map(categories.map((c) => [c.lettre, c.nom]));

  return (
    <>
      <BarreImpression ids={[]} aMarquer={false}>
        <h1 className="text-2xl font-bold text-encre">Liste de contrôle</h1>
        <p>Document réservé au bureau : il relie chaque code à sa récompense. Ne le laissez pas sur le stand.</p>
      </BarreImpression>
      <div className="p-4 print:p-0">
        <h2 className="mb-2 hidden text-lg font-bold print:block">
          {evenement.nom} : liste de contrôle des enveloppes ({enveloppes.length})
        </h2>
        <table className="controle w-full text-left">
          <thead>
            <tr>
              <th>Code</th>
              <th>Récompense</th>
              <th>Catégorie</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {enveloppes.map((e) => (
              <tr key={e.id}>
                <td className="font-code font-bold whitespace-nowrap">{e.code}</td>
                <td>{e.recompenses?.nom}</td>
                <td>{nomCategorie.get(e.lettre) ?? e.lettre}</td>
                <td>
                  {STATUTS[e.statut]}
                  {e.statut === "remise" && e.remise_par_nom ? ` (${e.remise_par_nom})` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
