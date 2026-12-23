import type { Mode } from "@/lib/modes";
import Link from "next/link";
import { Champ, Formulaire } from "@/components/formulaire";
import { SansEvenement } from "@/components/sans-evenement";
import { exigerMembre } from "@/lib/auth";
import { lireContexte } from "@/lib/contexte";
import { centimesVersEuros, centimesVersSaisie } from "@/lib/montants";
import { creerClientServeur } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";
import { enregistrerMenu, enregistrerReservation } from "./actions";
import { BoutonSupprimerReservation } from "./elements";

export const metadata = { title: "Repas" };

const NOM_MODE: Record<Mode, string> = { cb: "CB", especes: "espèces", cheque: "chèque", helloasso: "HelloAsso", offert: "offert" };

type Menu = Tables<"menus_repas">;
type Reservation = Tables<"reservations"> & { reservation_lignes: { menu_id: string; quantite: number }[] };

export default async function PageRepas({ searchParams }: PageProps<"/repas">) {
  const membre = await exigerMembre();
  const bureau = membre.role === "bureau";
  const { evenement } = await lireContexte();
  if (!evenement) return <SansEvenement bureau={bureau} />;
  const supabase = await creerClientServeur();

  if (!bureau) {
    // Les bénévoles ne voient pas les coordonnées : seulement l'accueil et les totaux.
    const { data: arrivees } = await supabase.rpc("liste_arrivees");
    const liste = arrivees ?? [];
    return (
      <>
        <h1 className="text-2xl font-bold text-encre">Repas</h1>
        <p>
          {liste.reduce((n, r) => n + r.couverts, 0)} couverts réservés, {liste.filter((r) => r.arrive).reduce((n, r) => n + r.couverts, 0)} arrivés.
        </p>
        <Link href="/repas/arrivees" className="bouton">
          Accueil des convives
        </Link>
      </>
    );
  }

  const { q } = await searchParams;
  const recherche = typeof q === "string" ? q.trim().toLowerCase() : "";
  const [{ data: menus }, { data: reservations }] = await Promise.all([
    supabase.from("menus_repas").select("*").eq("evenement_id", evenement.id).order("ordre").order("nom"),
    supabase.from("reservations").select("*, reservation_lignes(menu_id, quantite)").eq("evenement_id", evenement.id).order("nom"),
  ]);
  const listeMenus = menus ?? [];
  const toutes = (reservations ?? []) as Reservation[];
  const affichees = recherche
    ? toutes.filter((r) => [r.nom, r.telephone, r.email].some((v) => v?.toLowerCase().includes(recherche)))
    : toutes;
  const couverts = toutes.reduce((n, r) => n + r.couverts, 0);
  const encaisse = toutes.filter((r) => r.paye).reduce((n, r) => n + r.montant_cents, 0);
  const aEncaisser = toutes.filter((r) => !r.paye).reduce((n, r) => n + r.montant_cents, 0);
  const parMenu = listeMenus.map((m) => ({
    menu: m,
    n: toutes.flatMap((r) => r.reservation_lignes).filter((l) => l.menu_id === m.id).reduce((n, l) => n + l.quantite, 0),
  }));

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Repas</h1>
      <Link href="/repas/arrivees" className="bouton">
        Accueil des convives
      </Link>

      <section className="flex flex-col gap-1 rounded-bouton bg-papier p-4">
        <p className="text-xl font-bold text-encre">
          {couverts} couvert{couverts > 1 ? "s" : ""}, {toutes.length} réservation{toutes.length > 1 ? "s" : ""}
        </p>
        {parMenu.length > 1 && <p className="text-doux">{parMenu.map((p) => `${p.n} ${p.menu.nom}`).join(", ")}</p>}
        <p>
          Encaissé : <strong>{centimesVersEuros(encaisse) || "0 €"}</strong>. Reste à encaisser :{" "}
          <strong className={aEncaisser ? "text-alerte" : ""}>{centimesVersEuros(aEncaisser) || "0 €"}</strong>.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Réservations</h2>
        {listeMenus.length === 0 ? (
          <p className="rounded-bouton bg-papier p-4">Ajoutez d&apos;abord au moins un menu (plus bas), puis les réservations.</p>
        ) : (
          <details className="rounded-bouton bg-papier p-4" open={toutes.length === 0}>
            <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Nouvelle réservation</summary>
            <Formulaire action={enregistrerReservation} libelle="Enregistrer la réservation" className="mt-3 flex flex-col gap-3">
              <ChampsReservation menus={listeMenus} />
            </Formulaire>
          </details>
        )}

        {toutes.length > 0 && (
          <form className="flex gap-2" role="search">
            <input name="q" type="search" defaultValue={recherche} placeholder="Nom, téléphone ou mail" aria-label="Chercher une réservation" className="champ" />
            <button type="submit" className="bouton bouton-secondaire shrink-0">
              Chercher
            </button>
          </form>
        )}

        <ul className="flex flex-col gap-2">
          {affichees.map((r) => (
            <li key={r.id} className="rounded-bouton bg-papier p-3">
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                  <span className="flex flex-1 flex-col">
                    <span className="font-bold">{r.nom}</span>
                    <span className="text-sm text-doux">
                      {r.reservation_lignes
                        .map((l) => `${l.quantite} ${listeMenus.find((m) => m.id === l.menu_id)?.nom ?? ""}`)
                        .join(", ")}
                      {r.arrive ? ", arrivé" : ""}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-code font-bold">{centimesVersEuros(r.montant_cents)}</span>
                    <span className={`text-sm ${r.paye ? "text-ok" : "font-bold text-alerte"}`}>
                      {r.paye ? `payé ${r.mode_paiement ? NOM_MODE[r.mode_paiement] : ""}` : "à payer"}
                    </span>
                  </span>
                </summary>
                <div className="mt-3 flex flex-col gap-3">
                  {(r.telephone || r.email) && (
                    <p className="flex flex-wrap gap-x-4">
                      {r.telephone && (
                        <a href={`tel:${r.telephone.replace(/\s/g, "")}`} className="min-h-11 content-center text-encre underline">
                          {r.telephone}
                        </a>
                      )}
                      {r.email && (
                        <a href={`mailto:${r.email}`} className="min-h-11 content-center break-all text-encre underline">
                          {r.email}
                        </a>
                      )}
                    </p>
                  )}
                  {r.paye_par_nom && <p className="text-sm text-doux">Paiement noté par {r.paye_par_nom}.</p>}
                  <Formulaire action={enregistrerReservation} className="flex flex-col gap-3 border-t-2 border-trait pt-3">
                    <input type="hidden" name="id" value={r.id} />
                    <ChampsReservation menus={listeMenus} r={r} />
                  </Formulaire>
                  <BoutonSupprimerReservation id={r.id} nom={r.nom} />
                </div>
              </details>
            </li>
          ))}
          {recherche && affichees.length === 0 && <li className="text-doux">Aucune réservation trouvée.</li>}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-encre">Menus</h2>
        <ul className="flex flex-col gap-2">
          {listeMenus.map((m) => (
            <li key={m.id} className="rounded-bouton bg-papier p-3">
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                  <span className={`flex-1 font-bold ${m.actif ? "" : "text-doux line-through"}`}>{m.nom}</span>
                  <span className="font-code">{centimesVersEuros(m.prix_cents) || "0 €"}</span>
                </summary>
                <Formulaire action={enregistrerMenu} className="mt-3 flex flex-col gap-3">
                  <input type="hidden" name="id" value={m.id} />
                  <ChampsMenu m={m} />
                  <label className="flex min-h-11 items-center gap-3 font-bold">
                    <input type="checkbox" name="actif" defaultChecked={m.actif} className="size-6" />
                    Proposé aux nouvelles réservations
                  </label>
                </Formulaire>
              </details>
            </li>
          ))}
        </ul>
        <details className="rounded-bouton bg-papier p-4" open={listeMenus.length === 0}>
          <summary className="min-h-11 cursor-pointer content-center font-bold text-encre">Ajouter un menu</summary>
          <Formulaire action={enregistrerMenu} libelle="Ajouter le menu" className="mt-3 flex flex-col gap-3">
            <ChampsMenu />
          </Formulaire>
        </details>
      </section>
    </>
  );
}

function ChampsMenu({ m }: { m?: Menu }) {
  const id = m?.id ?? "nouveau-menu";
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Champ label="Nom" htmlFor={`${id}-nom`}>
          <input id={`${id}-nom`} name="nom" required defaultValue={m?.nom} placeholder="Adulte" className="champ" />
        </Champ>
      </div>
      <Champ label="Prix" aide="(euros)" htmlFor={`${id}-prix`}>
        <input id={`${id}-prix`} name="prix" inputMode="decimal" required defaultValue={m ? centimesVersSaisie(m.prix_cents) : ""} className="champ" />
      </Champ>
      <Champ label="Ordre" htmlFor={`${id}-ordre`}>
        <input id={`${id}-ordre`} name="ordre" inputMode="numeric" defaultValue={m?.ordre ?? 0} className="champ" />
      </Champ>
    </div>
  );
}

function ChampsReservation({ menus, r }: { menus: Menu[]; r?: Reservation }) {
  const id = r?.id ?? "nouvelle";
  // Les menus désactivés restent visibles s'ils sont déjà dans la réservation.
  const proposes = menus.filter((m) => m.actif || r?.reservation_lignes.some((l) => l.menu_id === m.id));
  const quantite = (menuId: string) => r?.reservation_lignes.find((l) => l.menu_id === menuId)?.quantite ?? "";
  return (
    <>
      <Champ label="Nom" htmlFor={`${id}-nom`}>
        <input id={`${id}-nom`} name="nom" required defaultValue={r?.nom} placeholder="Famille Martin" className="champ" />
      </Champ>
      <div className="grid grid-cols-2 gap-3">
        <Champ label="Téléphone" htmlFor={`${id}-tel`}>
          <input id={`${id}-tel`} name="telephone" type="tel" defaultValue={r?.telephone ?? ""} className="champ" />
        </Champ>
        <Champ label="Mail" htmlFor={`${id}-mail`}>
          <input id={`${id}-mail`} name="email" type="email" defaultValue={r?.email ?? ""} className="champ" />
        </Champ>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-bold">{proposes.length > 1 ? "Couverts par menu" : "Couverts"}</legend>
        {proposes.map((m) => (
          <label key={m.id} className="flex items-center gap-3">
            <input
              name={`menu_${m.id}`}
              inputMode="numeric"
              defaultValue={quantite(m.id) || (proposes.length === 1 && !r ? 1 : "")}
              aria-label={`Couverts ${m.nom}`}
              className="champ w-20 text-center"
            />
            <span className="flex-1">{m.nom}</span>
            <span className="font-code text-doux">{centimesVersEuros(m.prix_cents) || "0 €"}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 items-end gap-3">
        <label className="flex min-h-12 items-center gap-3 font-bold">
          <input type="checkbox" name="paye" defaultChecked={r?.paye} className="size-6" />
          Déjà payé
        </label>
        <Champ label="Mode de paiement" htmlFor={`${id}-mode`}>
          <select id={`${id}-mode`} name="mode" defaultValue={r?.mode_paiement ?? ""} className="champ">
            <option value="">Pas encore</option>
            <option value="cb">CB</option>
            <option value="especes">Espèces</option>
            <option value="cheque">Chèque</option>
            <option value="helloasso">HelloAsso</option>
          </select>
        </Champ>
      </div>
      <Champ label="Notes" aide="(allergies, placement… visibles par le bureau seulement)" htmlFor={`${id}-notes`}>
        <textarea id={`${id}-notes`} name="notes" rows={2} defaultValue={r?.notes ?? ""} className="champ" />
      </Champ>
    </>
  );
}
