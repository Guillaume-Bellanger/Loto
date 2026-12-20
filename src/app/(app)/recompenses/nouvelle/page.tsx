import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";
import { SansEvenement } from "@/components/sans-evenement";
import { FormulaireRecompense } from "../formulaire-recompense";

export const metadata = { title: "Nouvelle récompense" };

export default async function NouvelleRecompense({ searchParams }: PageProps<"/recompenses/nouvelle">) {
  const membre = await exigerMembre();
  const { evenement, categories, seuilSuperLotCents } = await lireContexte();
  const { ok, jeu } = await searchParams;
  if (!evenement) return <SansEvenement bureau={membre.role === "bureau"} />;

  const donateurs =
    membre.role === "bureau" ? ((await (await creerClientServeur()).from("donateurs").select("id, nom").order("nom")).data ?? []) : [];

  return (
    <>
      <Link href="/recompenses" className="min-h-11 content-center text-encre underline">
        Retour aux récompenses
      </Link>
      <h1 className="text-2xl font-bold text-encre">Nouvelle récompense</h1>
      {typeof ok === "string" && (
        <p role="status" className="rounded-bouton bg-ok-fond p-3 font-bold text-ok">
          « {ok} » enregistrée.
        </p>
      )}
      <FormulaireRecompense
        key={typeof ok === "string" ? ok : "nouvelle"}
        valeurs={{
          id: null,
          nom: "",
          valeur: "",
          quantite: 1,
          jeu: jeu === "loto" ? "loto" : "tombola",
          categorieId: null,
          categorieForcee: false,
          collecte: "recu",
          notes: "",
          photoPath: null,
          photoUrl: null,
          donateurId: null,
          remerciement: false,
        }}
        evenementId={evenement.id}
        categories={categories}
        seuilSuperLotCents={seuilSuperLotCents}
        bureau={membre.role === "bureau"}
        donateurs={donateurs}
      />
    </>
  );
}
