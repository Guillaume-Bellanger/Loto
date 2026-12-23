"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  nouvelleVente,
  stockageIndexedDb,
  viderFile,
  type ResultatEnvoi,
  type Stockage,
  type VenteEnAttente,
} from "@/lib/file-ventes";
import { centimesVersEuros, eurosVersCentimes } from "@/lib/montants";
import { creerClientNavigateur } from "@/lib/supabase/client";

/** Un bouton de caisse : formule de cartons ou produit de la buvette. */
export type Article = {
  id: string;
  nom: string;
  prix_cents: number;
  /** Petit texte sous le nom (stock restant, etc.). */
  detail?: string;
  /** Le détail est une alerte (stock bas). */
  alerte?: boolean;
  /** Regroupement à l'écran (catégorie), dans l'ordre d'arrivée. */
  groupe?: string;
  /** Classe de couleur de bordure (catégorie). */
  bord?: string;
  /** Unités comptées dans le total (cartons) ; absent = rien à compter. */
  unites?: number;
};
type Mode = VenteEnAttente["mode"];
type Historique = VenteEnAttente & { etat: "attente" | "enregistree" | "annulee" | "refusee"; id?: string; message?: string };

const NOM_MODE: Record<Mode, string> = { cb: "CB", especes: "espèces", cheque: "chèque", helloasso: "HelloAsso", offert: "offert" };
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const BILLETS = [500, 1000, 2000, 5000];

/** Erreurs définitives (la vente ne passera jamais) ; tout le reste est réessayé plus tard. */
function estRejet(code: string | undefined) {
  return !!code && (code === "P0001" || code.startsWith("22") || code.startsWith("23"));
}

export function Caisse({
  caisse,
  titre,
  retour,
  evenement,
  articles,
  aucunArticle,
  unite,
  modesEnPlus = [],
  bandeau,
}: {
  caisse: VenteEnAttente["caisse"];
  titre: string;
  retour: string;
  evenement: string | null;
  articles: Article[];
  /** Message quand il n'y a encore aucun article. */
  aucunArticle: string;
  /** Nom de l'unité comptée, au singulier et au pluriel (ex. carton, cartons). */
  unite?: [string, string];
  /** Modes proposés en plus de CB, espèces et chèque (HelloAsso, offert). */
  modesEnPlus?: ("helloasso" | "offert")[];
  /** Information affichée en haut de la caisse (stock de cartons). */
  bandeau?: { texte: string; alerte?: boolean };
}) {
  const router = useRouter();
  const cleHistorique = `caisse-${caisse}-historique`;
  const supabase = useMemo(() => creerClientNavigateur(), []);
  const stockage = useRef<Stockage | null>(null);
  const envoiEnCours = useRef(false);
  const idsServeur = useRef(new Map<string, string>());
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [especes, setEspeces] = useState(false);
  const [recu, setRecu] = useState<number | null>(null);
  // Somme reçue tapée à la main (pièces, billets mélangés...), prioritaire sur les boutons.
  const [recuLibre, setRecuLibre] = useState("");
  const [historique, setHistorique] = useState<Historique[]>([]);
  const [enAttente, setEnAttente] = useState(0);
  const [enLigne, setEnLigne] = useState(true);
  const [message, setMessage] = useState<{ type: "ok" | "alerte"; texte: string } | null>(null);

  const lignes = articles
    .filter((a) => panier[a.id])
    .map((a) => ({ article_id: a.id, quantite: panier[a.id], libelle: a.nom, prix_cents: a.prix_cents, nb: a.unites ?? 0 }));
  const total = lignes.reduce((n, l) => n + l.prix_cents * l.quantite, 0);
  const unites = lignes.reduce((n, l) => n + l.nb * l.quantite, 0);
  const somme = recuLibre.trim() ? eurosVersCentimes(recuLibre) : recu;
  const texteUnites = unite && unites > 0 ? `${unites} ${unites > 1 ? unite[1] : unite[0]}` : "";
  // Regroupement fait main : Map.groupBy manque sur les iPhone d'avant iOS 17.4.
  const groupes = new Map<string, Article[]>();
  for (const a of articles) groupes.set(a.groupe ?? "", [...(groupes.get(a.groupe ?? "") ?? []), a]);

  const envoyer = useCallback(
    async (v: VenteEnAttente): Promise<ResultatEnvoi> => {
      if (!navigator.onLine) return { statut: "reseau" };
      const { data, error } = await supabase.rpc("enregistrer_vente", {
        p_client_id: v.client_id,
        p_caisse: v.caisse,
        p_mode: v.mode,
        p_lignes: v.lignes.map((l) => ({ [v.caisse === "cartons" ? "formule_id" : "produit_id"]: l.article_id, quantite: l.quantite })),
        p_vendu_le: v.vendu_le,
      });
      if (error) return estRejet(error.code) ? { statut: "rejet", message: error.message } : { statut: "reseau" };
      return { statut: "ok", id: (data as { id: string }).id };
    },
    [supabase],
  );

  const synchroniser = useCallback(async () => {
    const s = stockage.current;
    if (!s || envoiEnCours.current) return;
    envoiEnCours.current = true;
    try {
      const r = await viderFile(s, envoyer);
      setEnAttente(r.restantes);
      for (const e of r.envoyees) idsServeur.current.set(e.client_id, e.id);
      // Rafraîchit les données de la page (stock restant).
      if (r.envoyees.length) router.refresh();
      if (r.envoyees.length || r.rejetees.length) {
        setHistorique((h) =>
          h.map((v) => {
            const ok = r.envoyees.find((e) => e.client_id === v.client_id);
            if (ok) return { ...v, etat: "enregistree", id: ok.id };
            const ko = r.rejetees.find((e) => e.vente.client_id === v.client_id);
            if (ko) return { ...v, etat: "refusee", message: ko.message };
            return v;
          }),
        );
      }
      if (r.rejetees.length) {
        setMessage({ type: "alerte", texte: `${r.rejetees.length} vente(s) refusée(s) : ${r.rejetees[0].message} Ressaisissez-la si besoin.` });
      }
    } catch {
      // IndexedDB indisponible : on réessaiera.
    } finally {
      envoiEnCours.current = false;
    }
  }, [envoyer, router]);

  // Historique gardé le temps de l'onglet (survit à un rechargement).
  const restaure = useRef(false);
  useEffect(() => {
    if (!restaure.current) {
      restaure.current = true;
      try {
        const h = JSON.parse(sessionStorage.getItem(cleHistorique) ?? "[]") as Historique[];
        for (const v of h) if (v.id) idsServeur.current.set(v.client_id, v.id);
        // Après le premier rendu, pour ne pas dérouter l'hydratation.
        if (h.length) queueMicrotask(() => setHistorique(h));
      } catch {
        // Historique illisible : on repart de zéro.
      }
      return;
    }
    sessionStorage.setItem(cleHistorique, JSON.stringify(historique));
  }, [historique, cleHistorique]);

  // File locale, réseau, envoi régulier et écran allumé.
  useEffect(() => {
    try {
      stockage.current = stockageIndexedDb();
    } catch {
      stockage.current = null;
    }
    const maj = () => {
      setEnLigne(navigator.onLine);
      if (navigator.onLine) synchroniser();
    };
    maj();
    stockage.current?.lister().then((l) => setEnAttente(l.length)).catch(() => {});
    window.addEventListener("online", maj);
    window.addEventListener("offline", maj);
    const minuterie = window.setInterval(synchroniser, 15000);
    let verrou: WakeLockSentinel | null = null;
    navigator.wakeLock?.request("screen").then((v) => (verrou = v)).catch(() => {});
    return () => {
      window.removeEventListener("online", maj);
      window.removeEventListener("offline", maj);
      window.clearInterval(minuterie);
      verrou?.release().catch(() => {});
    };
  }, [synchroniser]);

  function modifier(id: string, delta: number) {
    setMessage(null);
    setPanier((p) => {
      const n = Math.max(0, (p[id] ?? 0) + delta);
      const suivant = { ...p, [id]: n };
      if (!n) delete suivant[id];
      return suivant;
    });
  }

  async function encaisser(mode: Mode) {
    if (!lignes.length) return;
    if (mode === "offert" && !window.confirm(`Offrir ce panier (${centimesVersEuros(total)}) ? Rien ne sera encaissé, le stock sera décompté.`)) return;
    const vente = nouvelleVente(
      caisse,
      mode,
      lignes.map(({ article_id, quantite, libelle, prix_cents }) => ({ article_id, quantite, libelle, prix_cents })),
    );
    if (stockage.current) {
      try {
        await stockage.current.ajouter(vente);
      } catch {
        stockage.current = null;
      }
    }
    setHistorique((h) => [{ ...vente, etat: "attente" as const }, ...h].slice(0, 20));
    setPanier({});
    setEspeces(false);
    setRecu(null);
    setRecuLibre("");
    setMessage({
      type: "ok",
      texte:
        mode === "offert"
          ? `Offert, d'une valeur de ${centimesVersEuros(vente.total_cents)}${texteUnites ? `, ${texteUnites}` : ""}. Rien à encaisser.`
          : `Vente de ${centimesVersEuros(vente.total_cents)} en ${NOM_MODE[mode]}${texteUnites ? `, ${texteUnites}` : ""}.`,
    });

    if (stockage.current) {
      setEnAttente((n) => n + 1);
      await synchroniser();
    } else {
      // Sans stockage local : envoi direct.
      const r = await envoyer(vente);
      if (r.statut === "ok") idsServeur.current.set(vente.client_id, r.id);
      setHistorique((h) =>
        h.map((v) =>
          v.client_id !== vente.client_id
            ? v
            : r.statut === "ok"
              ? { ...v, etat: "enregistree", id: r.id }
              : { ...v, etat: "refusee", message: r.statut === "rejet" ? r.message : "Pas de réseau : vente non enregistrée." },
        ),
      );
      if (r.statut !== "ok") setMessage({ type: "alerte", texte: "La vente n'a pas pu être enregistrée. Notez-la sur papier." });
    }
  }

  async function annulerDerniere() {
    const derniere = historique.find((v) => v.etat !== "annulee" && v.etat !== "refusee");
    if (!derniere) return;
    if (!window.confirm(`Annuler la vente de ${centimesVersEuros(derniere.total_cents)} (${heure.format(new Date(derniere.vendu_le))}) ?`)) return;

    if (derniere.etat === "attente" && stockage.current) {
      const toujours = (await stockage.current.lister()).some((v) => v.client_id === derniere.client_id);
      if (toujours) {
        await stockage.current.retirer(derniere.client_id);
        setEnAttente((n) => Math.max(0, n - 1));
        setHistorique((h) => h.map((v) => (v.client_id === derniere.client_id ? { ...v, etat: "annulee" } : v)));
        setMessage({ type: "ok", texte: "Vente annulée." });
        return;
      }
      await synchroniser();
    }
    const id = idsServeur.current.get(derniere.client_id);
    if (!id) {
      setMessage({ type: "alerte", texte: "Vente en cours d'envoi. Réessayez dans un instant." });
      return;
    }
    const { error } = await supabase.rpc("annuler_vente", { p_vente_id: id });
    if (error) {
      setMessage({ type: "alerte", texte: error.code === "P0001" ? error.message : "Annulation impossible. Vérifiez le réseau." });
      return;
    }
    setHistorique((h) => h.map((v) => (v.client_id === derniere.client_id ? { ...v, etat: "annulee" } : v)));
    setMessage({ type: "ok", texte: "Vente annulée." });
  }

  const totalSession = historique.filter((v) => v.etat !== "annulee" && v.etat !== "refusee");

  return (
    <div className="flex min-h-dvh flex-col bg-fond">
      <header className="flex items-center gap-3 bg-encre px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-papier">
        <Link href={retour} className="flex min-h-11 items-center font-bold underline">
          Quitter
        </Link>
        <span className="flex-1 truncate text-sm">{evenement ?? "Aucun événement"}</span>
        <span role="status" className={`rounded-full px-3 py-1 text-sm font-bold ${enLigne ? "bg-ok" : "bg-alerte"}`}>
          {enLigne ? "En ligne" : "Hors ligne"}
          {enAttente > 0 && `, ${enAttente} en attente`}
        </span>
      </header>

      {evenement && bandeau && (
        <p role="status" className={`px-4 py-2 text-center font-bold ${bandeau.alerte ? "bg-alerte-fond text-alerte" : "bg-papier text-encre"}`}>
          {bandeau.texte}
        </p>
      )}

      {!evenement ? (
        <p className="m-6 rounded-bouton bg-papier p-4">Aucun événement en cours. Le bureau le choisit dans les réglages.</p>
      ) : articles.length === 0 ? (
        <p className="m-6 rounded-bouton bg-papier p-4">{aucunArticle}</p>
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
          <h1 className="sr-only">{titre}</h1>
          {[...groupes].map(([groupe, liste]) => (
            <section key={groupe} aria-label={groupe || undefined} className="flex flex-col gap-2">
              {groupe && <h2 className="font-bold text-doux">{groupe}</h2>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {liste.map((a) => (
                  <div key={a.id} className="relative">
                    <button
                      type="button"
                      onClick={() => modifier(a.id, 1)}
                      className={`flex min-h-24 w-full flex-col items-start justify-between gap-1 rounded-bouton border-2 bg-papier p-3 text-left active:bg-ticket ${a.bord ? `border-l-[10px] ${a.bord}` : "border-encre"}`}
                    >
                      <span className="text-lg leading-tight font-bold text-encre">{a.nom}</span>
                      <span className="flex w-full items-baseline justify-between gap-2">
                        <span className="font-code text-xl font-bold">{centimesVersEuros(a.prix_cents)}</span>
                        {a.detail && <span className={`text-sm ${a.alerte ? "font-bold text-alerte" : "text-doux"}`}>{a.detail}</span>}
                      </span>
                    </button>
                    {panier[a.id] > 0 && (
                      <span className="pointer-events-none absolute -top-2 -right-2 flex size-9 items-center justify-center rounded-full bg-encre font-code text-lg font-bold text-papier">
                        {panier[a.id]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          <section aria-label="Panier" className="ticket flex flex-col gap-2 p-4">
            {lignes.length === 0 ? (
              <p className="text-center text-doux">Touchez un article pour l&apos;ajouter.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {lignes.map((l) => (
                  <li key={l.article_id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => modifier(l.article_id, -1)}
                      className="flex size-11 items-center justify-center rounded-full border-2 border-encre text-2xl font-bold"
                      aria-label={`Retirer un ${l.libelle}`}
                    >
                      −
                    </button>
                    <span className="flex-1">
                      {l.quantite} × {l.libelle}
                    </span>
                    <span className="font-code font-bold">{centimesVersEuros(l.prix_cents * l.quantite)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-baseline justify-between border-t-2 border-dashed border-encre/40 pt-2">
              <span className="font-bold">
                Total{texteUnites && `, ${texteUnites}`}
              </span>
              <span className="font-code text-4xl font-bold text-encre">{centimesVersEuros(total)}</span>
            </p>
          </section>

          {especes ? (
            <section aria-label="Paiement en espèces" className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
              <p className="font-bold">Somme reçue</p>
              <div className="grid grid-cols-4 gap-2">
                {BILLETS.filter((b) => b >= total || b === BILLETS.at(-1)).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => (setRecu(b), setRecuLibre(""))}
                    className={`filtre min-h-14 justify-center px-2 font-code text-lg whitespace-nowrap ${recu === b ? "bg-encre text-papier" : ""}`}
                    aria-pressed={recu === b}
                  >
                    {b / 100} €
                  </button>
                ))}
              </div>
              <label htmlFor="recu-libre" className="font-bold">
                Autre montant <span className="font-normal text-doux">(en euros)</span>
              </label>
              <input
                id="recu-libre"
                inputMode="decimal"
                autoComplete="off"
                value={recuLibre}
                onChange={(e) => (setRecuLibre(e.target.value), setRecu(null))}
                placeholder="Ex. 7,50"
                className="champ font-code text-xl"
              />
              {somme != null && Number.isNaN(somme) && (
                <p role="alert" className="font-bold text-alerte">
                  Montant illisible. Tapez par exemple 7 ou 7,50.
                </p>
              )}
              {somme != null && !Number.isNaN(somme) && somme >= total && (
                <p role="status" className="text-center text-2xl font-bold">
                  À rendre : <span className="font-code">{centimesVersEuros(somme - total)}</span>
                </p>
              )}
              {somme != null && !Number.isNaN(somme) && somme < total && (
                <p role="status" className="text-center text-2xl font-bold text-alerte">
                  Il manque : <span className="font-code">{centimesVersEuros(total - somme)}</span>
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => (setEspeces(false), setRecu(null), setRecuLibre(""))} className="bouton bouton-secondaire">
                  Retour
                </button>
                <button type="button" onClick={() => encaisser("especes")} className="bouton">
                  Valider la vente
                </button>
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <button type="button" disabled={!total} onClick={() => encaisser("cb")} className="bouton min-h-16 disabled:opacity-40">
                CB
              </button>
              <button type="button" disabled={!total} onClick={() => setEspeces(true)} className="bouton min-h-16 disabled:opacity-40">
                Espèces
              </button>
              <button type="button" disabled={!total} onClick={() => encaisser("cheque")} className="bouton min-h-16 disabled:opacity-40">
                Chèque
              </button>
              {modesEnPlus.includes("helloasso") && (
                <button
                  type="button"
                  disabled={!total}
                  onClick={() => encaisser("helloasso")}
                  className="bouton bouton-secondaire col-span-3 min-h-12 disabled:opacity-40 sm:col-span-1"
                >
                  Déjà payé sur HelloAsso
                </button>
              )}
              {modesEnPlus.includes("offert") && (
                <button
                  type="button"
                  disabled={!total}
                  onClick={() => encaisser("offert")}
                  className="bouton bouton-secondaire col-span-3 min-h-12 disabled:opacity-40 sm:col-span-1"
                >
                  Offert
                </button>
              )}
            </div>
          )}

          {message && (
            <p role="status" className={`rounded-bouton p-3 font-bold text-papier ${message.type === "ok" ? "bg-ok" : "bg-alerte"}`}>
              {message.texte}
            </p>
          )}

          {historique.length > 0 && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold text-encre">
                  Mes ventes sur cet écran : {totalSession.length}, {centimesVersEuros(totalSession.reduce((n, v) => n + (v.mode === "offert" ? 0 : v.total_cents), 0)) || "0 €"}
                </h2>
                <button type="button" onClick={annulerDerniere} className="bouton bouton-secondaire min-h-11 px-3 text-sm">
                  Annuler la dernière
                </button>
              </div>
              <ul className="flex flex-col gap-1 rounded-bouton bg-papier p-3 text-sm">
                {historique.map((v) => (
                  <li key={v.client_id} className={`flex gap-2 ${v.etat === "annulee" ? "text-doux line-through" : ""}`}>
                    <span className="font-code">{heure.format(new Date(v.vendu_le))}</span>
                    <span className="flex-1 truncate">{v.lignes.map((l) => `${l.quantite} × ${l.libelle}`).join(", ")}</span>
                    <span className="font-code font-bold">{centimesVersEuros(v.total_cents)}</span>
                    <span className={v.etat === "refusee" ? "font-bold text-alerte" : "text-doux"}>
                      {
                        {
                          attente: "en attente",
                          enregistree: NOM_MODE[v.mode],
                          annulee: "annulée",
                          refusee: "refusée",
                        }[v.etat]
                      }
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      )}
    </div>
  );
}
