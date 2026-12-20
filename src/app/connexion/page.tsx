import { NOM_APP } from "@/lib/config";
import { lireMembre } from "@/lib/auth";
import { FormulaireConnexion } from "./formulaire";
import { seDeconnecter } from "./actions";

export const metadata = { title: "Connexion" };

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const { email, raison } = await searchParams;
  const membre = await lireMembre();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 p-6">
      <header className="ticket px-8 py-6">
        <h1 className="text-3xl font-bold text-encre">{NOM_APP}</h1>
        <p className="mt-1">Espace des bénévoles</p>
      </header>

      {raison === "acces" && !membre && (
        <p className="rounded-bouton bg-papier p-3">
          Ce compte n&apos;a pas, ou plus, accès à l&apos;application. Demandez un lien d&apos;invitation au bureau.
        </p>
      )}

      <FormulaireConnexion emailInitial={typeof email === "string" ? email : ""} />

      {raison === "acces" && (
        <form action={seDeconnecter}>
          <button type="submit" className="text-doux underline">
            Se déconnecter de ce compte
          </button>
        </form>
      )}
    </main>
  );
}
