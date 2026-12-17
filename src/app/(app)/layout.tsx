import Link from "next/link";
import { exigerMembre } from "@/lib/auth";
import { NOM_APP } from "@/lib/config";
import { seDeconnecter } from "@/app/connexion/actions";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const membre = await exigerMembre();

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-encre text-papier">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Link href="/" className="text-lg font-bold">
            {NOM_APP}
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span>
              {membre.nom}
              {membre.role === "bureau" && <span className="ml-2 rounded bg-ticket px-1.5 py-0.5 font-bold text-texte">bureau</span>}
            </span>
            <form action={seDeconnecter}>
              <button type="submit" className="min-h-11 underline">
                Sortir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  );
}
