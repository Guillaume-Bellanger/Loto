import { exigerBureau } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/server";
import { NouvelleInvitation } from "./nouvelle-invitation";
import { LigneMembre } from "./ligne-membre";
import { supprimerInvitation } from "./actions";

export const metadata = { title: "Membres" };

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export default async function PageMembres() {
  const moi = await exigerBureau();
  const supabase = await creerClientServeur();

  const [{ data: membres }, { data: invitations }] = await Promise.all([
    supabase.from("profils").select("id, nom, role, actif").order("actif", { ascending: false }).order("nom"),
    supabase
      .from("invitations")
      .select("id, role, note, expire_le")
      .is("utilisee_le", null)
      .gt("expire_le", new Date().toISOString())
      .order("cree_le", { ascending: false }),
  ]);

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Membres</h1>

      <NouvelleInvitation />

      {invitations && invitations.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold text-encre">Invitations en attente</h2>
          <ul className="flex flex-col gap-2">
            {invitations.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 rounded-bouton bg-papier p-4">
                <span>
                  <strong>{i.role === "bureau" ? "Bureau" : "Bénévole"}{i.note && `, ${i.note}`}</strong>
                  <span className="block text-doux">
                    Valable jusqu&apos;au {dateCourte.format(new Date(i.expire_le))}
                  </span>
                </span>
                <form action={supprimerInvitation.bind(null, i.id)}>
                  <button type="submit" className="bouton bouton-secondaire min-h-11 text-base">
                    Annuler
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Équipe</h2>
        <ul className="flex flex-col gap-2">
          {(membres ?? []).map((m) => (
            <LigneMembre
              key={m.id}
              id={m.id}
              nom={m.nom}
              role={m.role as "bureau" | "benevole"}
              actif={m.actif}
              estMoi={m.id === moi.id}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
