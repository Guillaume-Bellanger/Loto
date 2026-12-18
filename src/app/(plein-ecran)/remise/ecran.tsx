"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ALPHABET_SUFFIXE } from "@/lib/codes";
import { consulterCode, dernieresRemises, remettre, type Remise, type ResultatCode } from "./actions";

type Saisie = { lettre: string; chiffres: string; suffixe: string; phase: "lettre" | "chiffres" | "suffixe" };
const VIDE: Saisie = { lettre: "", chiffres: "", suffixe: "", phase: "lettre" };

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const heureJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" });

function codeDe(s: Saisie) {
  return s.lettre + s.chiffres + (s.phase === "suffixe" ? `-${s.suffixe}` : "");
}

export function EcranRemise({
  evenement,
  lettres,
  historiqueInitial,
}: {
  evenement: string | null;
  lettres: string[];
  historiqueInitial: Remise[];
}) {
  const [mode, setMode] = useState<"scan" | "saisie">("saisie");
  const [saisie, setSaisie] = useState<Saisie>(VIDE);
  const [resultat, setResultat] = useState<ResultatCode | null>(null);
  const [historique, setHistorique] = useState(historiqueInitial);
  const [enLigne, setEnLigne] = useState(true);
  const [enCours, demarrer] = useTransition();

  // Réseau et écran toujours allumé.
  useEffect(() => {
    const maj = () => setEnLigne(navigator.onLine);
    maj();
    window.addEventListener("online", maj);
    window.addEventListener("offline", maj);
    let verrou: WakeLockSentinel | null = null;
    const garderAllume = async () => {
      try {
        verrou = await navigator.wakeLock?.request("screen");
      } catch {
        // Non pris en charge : sans importance.
      }
    };
    garderAllume();
    const visible = () => document.visibilityState === "visible" && garderAllume();
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("online", maj);
      window.removeEventListener("offline", maj);
      document.removeEventListener("visibilitychange", visible);
      verrou?.release().catch(() => {});
    };
  }, []);

  const consulter = useCallback((code: string) => {
    demarrer(async () => {
      try {
        setResultat(await consulterCode(code));
      } catch {
        setResultat({ statut: "erreur", code, message: "Pas de réponse du serveur. Vérifiez le réseau et réessayez." });
      }
    });
  }, []);

  function suivant() {
    setResultat(null);
    setSaisie(VIDE);
  }

  function valider(code: string) {
    demarrer(async () => {
      try {
        const r = await remettre(code);
        setResultat(r);
        setHistorique(await dernieresRemises());
      } catch {
        setResultat({ statut: "erreur", code, message: "Pas de réponse du serveur. La remise n'est pas enregistrée : réessayez." });
      }
    });
  }

  // Clavier adapté : chaque touche selon l'étape.
  const touche = useCallback(
    (t: string) => {
      setSaisie((s) => {
        if (t === "effacer") {
          if (s.phase === "suffixe") return s.suffixe ? { ...s, suffixe: s.suffixe.slice(0, -1) } : { ...s, phase: "chiffres" };
          if (s.phase === "chiffres") return s.chiffres ? { ...s, chiffres: s.chiffres.slice(0, -1) } : VIDE;
          return VIDE;
        }
        if (s.phase === "lettre" && /^[A-Z]$/.test(t)) return { ...s, lettre: t, phase: "chiffres" };
        if (s.phase === "chiffres") {
          if (/^[0-9]$/.test(t) && s.chiffres.length < 4 && !(s.chiffres === "" && t === "0")) return { ...s, chiffres: s.chiffres + t };
          if (t === "lettres" && s.chiffres) return { ...s, phase: "suffixe" };
          if (ALPHABET_SUFFIXE.includes(t) && s.chiffres) return { ...s, phase: "suffixe", suffixe: t };
        }
        if (s.phase === "suffixe" && ALPHABET_SUFFIXE.includes(t) && s.suffixe.length < 3) return { ...s, suffixe: s.suffixe + t };
        return s;
      });
    },
    [],
  );

  // Code complet : consultation automatique.
  useEffect(() => {
    if (saisie.phase === "suffixe" && saisie.suffixe.length === 3 && !resultat) consulter(codeDe(saisie));
  }, [saisie, resultat, consulter]);

  // Clavier physique (PC, tablette avec clavier).
  useEffect(() => {
    if (mode !== "saisie") return;
    const ecoute = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (resultat) {
        if (e.key === "Escape") suivant();
        return;
      }
      if (e.key === "Backspace") touche("effacer");
      else if (e.key === "-" || e.key === " ") touche("lettres");
      else if (/^[a-zA-Z0-9]$/.test(e.key)) touche(e.key.toUpperCase());
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", ecoute);
    return () => window.removeEventListener("keydown", ecoute);
  }, [mode, resultat, touche]);

  return (
    <div className="flex min-h-dvh flex-col bg-encre text-papier">
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <Link href="/" className="flex min-h-11 items-center font-bold underline">
          Quitter
        </Link>
        <span className="truncate text-sm">{evenement ?? "Aucun événement en cours"}</span>
        <span className={`rounded-full px-2 py-0.5 text-sm font-bold ${enLigne ? "bg-ok-fond text-ok" : "bg-alerte text-papier"}`}>
          {enLigne ? "En ligne" : "Hors ligne"}
        </span>
      </header>

      <div role="tablist" aria-label="Mode de saisie" className="mx-4 grid grid-cols-2 gap-1 rounded-bouton bg-encre-clair p-1">
        {(["scan", "saisie"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className="min-h-12 rounded-[0.7rem] font-bold aria-selected:bg-papier aria-selected:text-encre"
          >
            {m === "scan" ? "Scanner le QR" : "Taper le code"}
          </button>
        ))}
      </div>

      {!enLigne && (
        <p role="alert" className="mx-4 mt-3 rounded-bouton bg-alerte p-3 font-bold">
          Pas de réseau : la remise est impossible tant que la connexion n&apos;est pas revenue (pour éviter de donner deux fois le même lot).
        </p>
      )}

      <main className="flex flex-1 flex-col gap-3 p-4">
        {mode === "scan" ? (
          <Scanner actif={!resultat && !enCours} onCode={consulter} />
        ) : (
          <Clavier saisie={saisie} lettres={lettres} onTouche={touche} />
        )}
      </main>

      <Historique remises={historique} />

      {(resultat || enCours) && (
        <Resultat resultat={resultat} enCours={enCours} onRemettre={valider} onSuivant={suivant} />
      )}
    </div>
  );
}

function Scanner({ actif, onCode }: { actif: boolean; onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const actifRef = useRef(actif);
  const dernier = useRef<{ code: string; t: number }>({ code: "", t: 0 });
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    actifRef.current = actif;
  }, [actif]);

  useEffect(() => {
    let arret: (() => void) | undefined;
    let annule = false;
    (async () => {
      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        const lecteur = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });
        const controles = await lecteur.decodeFromConstraints(
          { video: { facingMode: "environment" }, audio: false },
          video.current!,
          (res) => {
            if (!res || !actifRef.current) return;
            const code = res.getText().trim();
            const maintenant = Date.now();
            // Évite de relire le même papier en boucle.
            if (code === dernier.current.code && maintenant - dernier.current.t < 4000) return;
            dernier.current = { code, t: maintenant };
            navigator.vibrate?.(60);
            onCode(code);
          },
        );
        if (annule) controles.stop();
        else arret = () => controles.stop();
      } catch {
        setErreur("Caméra indisponible. Autorisez l'accès à la caméra dans le navigateur, ou tapez le code.");
      }
    })();
    return () => {
      annule = true;
      arret?.();
    };
  }, [onCode]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-bouton bg-black">
        <video ref={video} className="size-full object-cover" muted playsInline />
        <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-ticket" aria-hidden />
      </div>
      {erreur ? (
        <p role="alert" className="rounded-bouton bg-alerte p-3 font-bold">
          {erreur}
        </p>
      ) : (
        <p className="text-center">Placez le QR code du papier dans le cadre jaune.</p>
      )}
    </div>
  );
}

function Clavier({ saisie, lettres, onTouche }: { saisie: Saisie; lettres: string[]; onTouche: (t: string) => void }) {
  const cases = saisie.phase === "lettre" ? lettres : saisie.phase === "chiffres" ? ["1", "2", "3", "4", "5", "6", "7", "8", "9"] : ALPHABET_SUFFIXE.split("");
  const consigne =
    saisie.phase === "lettre" ? "Touchez la lettre du code" : saisie.phase === "chiffres" ? "Tapez le numéro, puis Lettres" : "Tapez les 3 lettres après le tiret";

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="ticket flex min-h-24 items-center justify-center px-6" aria-live="polite" aria-label={`Code saisi : ${codeDe(saisie) || "vide"}`}>
        <span className="font-code text-5xl font-bold tracking-wide text-encre">
          {saisie.lettre || <span className="opacity-30">B</span>}
          {saisie.chiffres || (saisie.lettre ? "" : <span className="opacity-30">12</span>)}
          {saisie.phase === "suffixe" ? (
            <>
              -{saisie.suffixe}
              <span className="opacity-30">{"___".slice(saisie.suffixe.length)}</span>
            </>
          ) : (
            !saisie.lettre && <span className="opacity-30">-KXP</span>
          )}
        </span>
      </div>
      <p className="text-center">{consigne}</p>

      <div className={`grid gap-2 ${saisie.phase === "suffixe" ? "grid-cols-6" : saisie.phase === "lettre" ? "grid-cols-5" : "grid-cols-3"}`}>
        {cases.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onTouche(t)}
            className={`rounded-bouton bg-papier font-code font-bold text-encre active:bg-ticket ${saisie.phase === "suffixe" ? "min-h-14 text-2xl" : "min-h-16 text-3xl"}`}
          >
            {t}
          </button>
        ))}
        {saisie.phase === "chiffres" && (
          <>
            <button type="button" onClick={() => onTouche("effacer")} className="min-h-16 rounded-bouton bg-encre-clair text-xl font-bold">
              Effacer
            </button>
            <button type="button" onClick={() => onTouche("0")} className="min-h-16 rounded-bouton bg-papier font-code text-3xl font-bold text-encre active:bg-ticket">
              0
            </button>
            <button
              type="button"
              disabled={!saisie.chiffres}
              onClick={() => onTouche("lettres")}
              className="min-h-16 rounded-bouton bg-ticket text-xl font-bold text-encre disabled:opacity-40"
            >
              Lettres
            </button>
          </>
        )}
      </div>
      {saisie.phase !== "chiffres" && saisie.lettre && (
        <button type="button" onClick={() => onTouche("effacer")} className="min-h-14 rounded-bouton bg-encre-clair text-xl font-bold">
          Effacer
        </button>
      )}
    </div>
  );
}

function Resultat({
  resultat,
  enCours,
  onRemettre,
  onSuivant,
}: {
  resultat: ResultatCode | null;
  enCours: boolean;
  onRemettre: (code: string) => void;
  onSuivant: () => void;
}) {
  const fond =
    !resultat || resultat.statut === "libre"
      ? "bg-papier text-texte"
      : resultat.statut === "remis"
        ? "bg-ok text-papier"
        : resultat.statut === "deja_remise"
          ? "bg-alerte text-papier"
          : "bg-ticket text-texte";

  return (
    <div role="dialog" aria-modal="true" aria-live="assertive" className={`fixed inset-0 z-10 flex flex-col gap-4 overflow-y-auto p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] ${fond}`}>
      {!resultat ? (
        <p className="m-auto text-2xl font-bold">Vérification…</p>
      ) : (
        <>
          <p className="font-code text-4xl font-bold">{resultat.code}</p>

          {resultat.statut === "inconnu" && (
            <>
              <h2 className="text-3xl font-bold">Code inconnu</h2>
              <p className="text-xl">Ce code n&apos;existe pas pour cet événement. Vérifiez la saisie lettre par lettre, ou appelez un membre du bureau.</p>
            </>
          )}

          {resultat.statut === "erreur" && (
            <>
              <h2 className="text-3xl font-bold">Pas de réponse</h2>
              <p className="text-xl">{resultat.message}</p>
            </>
          )}

          {(resultat.statut === "libre" || resultat.statut === "remis" || resultat.statut === "deja_remise") && (
            <>
              {resultat.statut === "deja_remise" && <h2 className="text-4xl font-bold">Déjà remis</h2>}
              {resultat.statut === "remis" && <h2 className="text-4xl font-bold">Lot remis</h2>}
              {resultat.lot.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resultat.lot.photoUrl} alt="" className="max-h-[38dvh] w-full rounded-bouton bg-papier object-contain" />
              )}
              <p className="text-3xl font-bold">{resultat.lot.nom}</p>
              {resultat.lot.categorie && <p className="text-lg opacity-80">{resultat.lot.categorie}</p>}
              {resultat.statut === "deja_remise" && (
                <p className="rounded-bouton bg-papier p-4 text-xl font-bold text-alerte">
                  Remis {heureJour.format(new Date(resultat.remiseLe))}
                  {resultat.remisePar ? ` par ${resultat.remisePar}` : ""}. Ne pas redonner le lot.
                </p>
              )}
            </>
          )}

          <div className="mt-auto flex flex-col gap-3">
            {resultat.statut === "libre" ? (
              <>
                <button
                  type="button"
                  disabled={enCours}
                  onClick={() => onRemettre(resultat.code)}
                  className="min-h-24 rounded-bouton bg-ok text-4xl font-bold text-papier active:scale-[0.98] disabled:opacity-60"
                >
                  {enCours ? "Enregistrement…" : "Remis"}
                </button>
                <button type="button" onClick={onSuivant} className="bouton bouton-secondaire">
                  Annuler
                </button>
              </>
            ) : (
              <button type="button" onClick={onSuivant} className="min-h-20 rounded-bouton bg-papier text-2xl font-bold text-encre shadow-[inset_0_0_0_3px_currentColor]">
                Code suivant
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Historique({ remises }: { remises: Remise[] }) {
  if (remises.length === 0) return null;
  return (
    <section className="bg-papier px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-texte">
      <h2 className="mb-2 font-bold text-encre">Dernières remises</h2>
      <ul className="flex flex-col divide-y divide-trait">
        {remises.slice(0, 8).map((r) => (
          <li key={r.code} className="flex items-baseline gap-3 py-1.5">
            <span className="w-14 shrink-0 text-doux tabular-nums">{heure.format(new Date(r.remiseLe))}</span>
            <span className="shrink-0 font-code font-bold">{r.code}</span>
            <span className="min-w-0 flex-1 truncate">{r.nom}</span>
            {r.remisePar && <span className="shrink-0 text-sm text-doux">{r.remisePar}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
