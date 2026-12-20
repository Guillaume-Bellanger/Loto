import Link from "next/link";
import { exigerBureau } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { SansEvenement } from "@/components/sans-evenement";
import { Import } from "./import";

export const metadata = { title: "Importer des récompenses" };

export default async function PageImport() {
  await exigerBureau();
  const { evenement } = await lireContexte();
  return (
    <>
      <Link href="/recompenses" className="min-h-11 content-center text-encre underline">
        Retour aux récompenses
      </Link>
      <h1 className="text-2xl font-bold text-encre">Importer des récompenses</h1>
      {evenement ? (
        <>
          <p>
            Les récompenses seront ajoutées à <strong>{evenement.nom}</strong>.
          </p>
          <Import />
        </>
      ) : (
        <SansEvenement bureau />
      )}
    </>
  );
}
