"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  nouvelleVente,
  stockageIndexedDb,
  viderFile,
  type ResultatEnvoi,
  type Stockage,
  type VenteEnAttente,
} from "@/lib/file-ventes";
import { centimesVersEuros } from "@/lib/montants";
import { creerClientNavigateur } from "@/lib/supabase/client";

type Formule = { id: string; nom: string; nb_cartons: number; prix_cents: number };
type Mode = VenteEnAttente["mode"];
type Historique = VenteEnAttente & { etat: "attente" | "enregistree" | "annulee" | "refusee"; id?: string; message?: string };

const NOM_MODE: Record<Mode, string> = { cb: "CB", especes: "espèces", cheque: "chèque" };
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const BILLETS = [500, 1000, 2000, 5000];
const CLE_HISTORIQUE = "caisse-cartons-historique";

/** Erreurs définitives (la vente ne passera jamais) ; tout le reste est réessayé plus tard. */
function estRejet(code: string | undefined) {
  return !!code && (code === "P0001" || code.startsWith("22") || code.startsWith("23"));
}

export function CaisseCartons({ evenement, formules }: { evenement: string | null; formules: Formule[] }) {
  const supabase = useMemo(() => creerClientNavigateur(), []);
  const stockage = useRef<Stockage | null>(null);
  const envoiEnCours = useRef(false);
  const idsServeur = useRef(new Map<string, string>());
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [especes, setEspeces] = useState(false);
  const [recu, setRecu] = useState<number | null>(null);
  const [historique, setHistorique] = useState<Historique[]>([]);
  const [enAttente, setEnAttente] = useState(0);
  const [enLigne, setEnLigne] = useState(true);
  const [message, setMessage] = useState<{ type: "ok" | "alerte"; texte: string } | null>(null);

  const lignes = formules
    .filter((f) => panier[f.id])
    .map((f) => ({ formule_id: f.id, quantite: panier[f.id], libelle: f.nom, prix_cents: f.prix_cents, nb: f.nb_cartons }));
  const total = lignes.reduce((n, l) => n + l.prix_cents * l.quantite, 0);
  const cartons = lignes.reduce((n, l) => n + l.nb * l.quantite, 0);

  const envoyer = useCallback(
    async (v: VenteEnAttente): Promise<ResultatEnvoi> => {
      if (!navigator.onLine) return { statut: "reseau" };
      const { data, error } = await supabase.rpc("enregistrer_vente", {
        p_client_id: v.client_id,
        p_caisse: v.caisse,
        p_mode: v.mode,
        p_lignes: v.lignes.map((l) => ({ formule_id: l.formule_id, quantite: l.quantite })),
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
  }, [envoyer]);

  // Historique gardé le temps de l'onglet (survit à un rechargement).
  const restaure = useRef(false);
  useEffect(() => {
    if (!restaure.current) {
      restaure.current = true;
      try {
        const h = JSON.parse(sessionStorage.getItem(CLE_HISTORIQUE) ?? "[]") as Historique[];
        for (const v of h) if (v.id) idsServeur.current.set(v.client_id, v.id);
        // Après le premier rendu, pour ne pas dérouter l'hydratation.
        if (h.length) queueMicrotask(() => setHistorique(h));
      } catch {
        // Historique illisible : on repart de zéro.
      }
      return;
    }
    sessionStorage.setItem(CLE_HISTORIQUE, JSON.stringify(historique));
  }, [historique]);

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
    const vente = nouvelleVente(
      "cartons",
      mode,
      lignes.map(({ formule_id, quantite, libelle, prix_cents }) => ({ formule_id, quantite, libelle, prix_cents })),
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
    setMessage({ type: "ok", texte: `Vente de ${centimesVersEuros(vente.total_cents)} en ${NOM_MODE[mode]}, ${cartons} carton${cartons > 1 ? "s" : ""}.` });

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
        <Link href="/loto" className="flex min-h-11 items-center font-bold underline">
          Quitter
        </Link>
        <span className="flex-1 truncate text-sm">{evenement ?? "Aucun événement"}</span>
        <span role="status" className={`rounded-full px-3 py-1 text-sm font-bold ${enLigne ? "bg-ok" : "bg-alerte"}`}>
          {enLigne ? "En ligne" : "Hors ligne"}
          {enAttente > 0 && `, ${enAttente} en attente`}
        </span>
      </header>

      {!evenement ? (
        <p className="m-6 rounded-bouton bg-papier p-4">Aucun événement en cours. Le bureau le choisit dans les réglages.</p>
      ) : formules.length === 0 ? (
        <p className="m-6 rounded-bouton bg-papier p-4">
          Aucune formule de cartons. Le bureau les ajoute dans Réglages, section Formules de cartons.
        </p>
      ) : (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
          <h1 className="sr-only">Vente des cartons</h1>
          <div className="grid grid-cols-2 gap-3">
            {formules.map((f) => (
              <div key={f.id} className="relative">
                <button
                  type="button"
                  onClick={() => modifier(f.id, 1)}
                  className="flex min-h-24 w-full flex-col items-start justify-between rounded-bouton border-2 border-encre bg-papier p-3 text-left active:bg-ticket"
                >
                  <span className="text-lg leading-tight font-bold text-encre">{f.nom}</span>
                  <span className="font-code text-xl font-bold">{centimesVersEuros(f.prix_cents)}</span>
                </button>
                {panier[f.id] > 0 && (
                  <span className="pointer-events-none absolute -top-2 -right-2 flex size-9 items-center justify-center rounded-full bg-encre font-code text-lg font-bold text-papier">
                    {panier[f.id]}
                  </span>
                )}
              </div>
            ))}
          </div>

          <section aria-label="Panier" className="ticket flex flex-col gap-2 p-4">
            {lignes.length === 0 ? (
              <p className="text-center text-doux">Touchez une formule pour l&apos;ajouter.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {lignes.map((l) => (
                  <li key={l.formule_id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => modifier(l.formule_id, -1)}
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
                Total{cartons > 0 && `, ${cartons} carton${cartons > 1 ? "s" : ""}`}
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
                    onClick={() => setRecu(b)}
                    className={`filtre min-h-14 justify-center font-code text-lg ${recu === b ? "bg-encre text-papier" : ""}`}
                    aria-pressed={recu === b}
                  >
                    {b / 100} €
                  </button>
                ))}
              </div>
              {recu != null && recu >= total && (
                <p className="text-center text-2xl font-bold">
                  À rendre : <span className="font-code">{centimesVersEuros(recu - total)}</span>
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => (setEspeces(false), setRecu(null))} className="bouton bouton-secondaire">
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
                  Mes ventes sur cet écran : {totalSession.length}, {centimesVersEuros(totalSession.reduce((n, v) => n + v.total_cents, 0))}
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
