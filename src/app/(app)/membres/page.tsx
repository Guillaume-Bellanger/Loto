import { BoutonPartager } from "@/components/bouton-partager";
import { exigerBureau } from "@/lib/auth";
import { qrSvg } from "@/lib/qr";
import { creerClientServeur } from "@/lib/supabase/server";
import { urlSite } from "@/lib/url-site";
import { NouvelleInvitation } from "./nouvelle-invitation";
import { LigneMembre } from "./ligne-membre";
import { supprimerInvitation } from "./actions";

export const metadata = { title: "Membres" };

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export default async function PageMembres() {
  const moi = await exigerBureau();
  const supabase = await creerClientServeur();

  const [{ data: membres }, { data: invitations }, { data: emails }] = await Promise.all([
    supabase.from("profils").select("id, nom, role, actif, a_ete_bureau, mail_verifie_le").order("actif", { ascending: false }).order("nom"),
    supabase
      .from("invitations")
      .select("id, role, note, expire_le, reutilisable, token_lien, nb_inscrits")
      .is("utilisee_le", null)
      .gt("expire_le", new Date().toISOString())
      .order("cree_le", { ascending: false }),
    supabase.rpc("emails_membres"),
  ]);
  const emailDe = new Map((emails ?? []).map((e) => [e.id, e.email]));
  const site = await urlSite();
  const equipes = await Promise.all(
    (invitations ?? [])
      .filter((i) => i.reutilisable && i.token_lien)
      .map(async (i) => {
        const lien = `${site}/invitation/${i.token_lien}`;
        return { ...i, lien, qr: await qrSvg(lien) };
      }),
  );
  const individuelles = (invitations ?? []).filter((i) => !i.reutilisable);

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Membres</h1>

      <NouvelleInvitation />

      {equipes.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold text-encre">Liens d&apos;équipe</h2>
          <ul className="flex flex-col gap-2">
            {equipes.map((i) => (
              <li key={i.id} className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
                <span>
                  <strong>{i.note || "Lien d'équipe"}</strong>
                  <span className="block text-doux">
                    Bénévoles, {i.nb_inscrits} inscrit{i.nb_inscrits > 1 ? "s" : ""}. Valable jusqu&apos;au{" "}
                    {dateCourte.format(new Date(i.expire_le))}.
                  </span>
                </span>
                <details className="flex flex-col gap-3">
                  <summary className="min-h-11 cursor-pointer content-center font-bold text-encre underline">Afficher le QR code</summary>
                  <div
                    role="img"
                    aria-label="QR code du lien d'équipe"
                    className="mx-auto mt-3 w-full max-w-80 [&>svg]:h-auto [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: i.qr }}
                  />
                  <p className="mt-2 text-center text-doux">À scanner avec l&apos;appareil photo du téléphone.</p>
                </details>
                <p className="break-all font-code text-sm">{i.lien}</p>
                <div className="flex flex-wrap gap-2">
                  <BoutonPartager lien={i.lien} texte="Lien pour rejoindre l'équipe des bénévoles :" className="bouton min-h-11 text-base" />
                  <form action={supprimerInvitation.bind(null, i.id)}>
                    <button type="submit" className="bouton bouton-secondaire min-h-11 text-base">
                      Désactiver le lien
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {individuelles.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold text-encre">Invitations en attente</h2>
          <ul className="flex flex-col gap-2">
            {individuelles.map((i) => (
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
              email={emailDe.get(m.id) ?? null}
              mailVerifie={m.mail_verifie_le !== null}
              corrigeable={m.role === "benevole" && !m.a_ete_bureau && m.mail_verifie_le === null}
              estMoi={m.id === moi.id}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
