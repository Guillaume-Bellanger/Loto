import Link from "next/link";

export const metadata = { title: "Page introuvable" };

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-encre">Page introuvable</h1>
      <p>Cette adresse ne mène à aucune page de l&apos;application. Le lien est peut-être incomplet ou ancien.</p>
      <p className="text-doux">
        Pour un lien d&apos;invitation, vérifiez qu&apos;il a été copié en entier, ou demandez-en un nouveau au bureau.
      </p>
      <Link href="/" className="bouton">
        Revenir à l&apos;accueil
      </Link>
    </main>
  );
}
