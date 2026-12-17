import { NOM_APP } from "@/lib/config";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { FormulaireInvitation } from "./formulaire";

export const metadata = { title: "Invitation" };

export default async function PageInvitation({ params }: PageProps<"/invitation/[token]">) {
  const { token } = await params;
  const { data } = await creerClientAdmin().rpc("verifier_invitation", { p_token: token });
  const invitation = data?.[0] as { role: "bureau" | "benevole" } | undefined;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 p-6">
      <header className="ticket px-8 py-6">
        <h1 className="text-3xl font-bold text-encre">{NOM_APP}</h1>
        <p className="mt-1">
          {invitation
            ? invitation.role === "bureau"
              ? "Invitation à rejoindre le bureau."
              : "Invitation à rejoindre les bénévoles."
            : "Invitation"}
        </p>
      </header>
      {invitation ? (
        <FormulaireInvitation token={token} />
      ) : (
        <p className="rounded-bouton bg-papier p-4">
          Ce lien d&apos;invitation n&apos;est plus valable : il a expiré ou a déjà servi. Demandez-en un nouveau au bureau.
        </p>
      )}
    </main>
  );
}
