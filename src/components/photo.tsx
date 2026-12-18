"use client";

import { useRef, useState } from "react";
import { creerClientNavigateur } from "@/lib/supabase/client";

const COTE_MAX = 1200;

/** Réduit la photo (1200 px, JPEG) avant l'envoi : rapide en 4G et économe en stockage gratuit. */
async function compresser(fichier: File): Promise<Blob> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * echelle);
  canvas.height = Math.round(image.height * echelle);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error("compression"))), "image/jpeg", 0.8));
}

export function ChampPhoto({ evenementId, cheminInitial, urlInitiale }: { evenementId: string; cheminInitial: string | null; urlInitiale: string | null }) {
  const [chemin, setChemin] = useState(cheminInitial ?? "");
  const [apercu, setApercu] = useState(urlInitiale);
  const [etat, setEtat] = useState<"repos" | "envoi" | "erreur">("repos");
  const input = useRef<HTMLInputElement>(null);

  async function choisir(fichier: File | undefined) {
    if (!fichier) return;
    setEtat("envoi");
    try {
      const blob = await compresser(fichier);
      const nouveauChemin = `${evenementId}/${crypto.randomUUID()}.jpg`;
      const { error } = await creerClientNavigateur().storage.from("photos").upload(nouveauChemin, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      setChemin(nouveauChemin);
      setApercu(URL.createObjectURL(blob));
      setEtat("repos");
    } catch {
      setEtat("erreur");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-bold">
        Photo <span className="font-normal text-doux">(facultatif)</span>
      </span>
      <input type="hidden" name="photo_path" value={chemin} />
      {apercu && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={apercu} alt="Photo de la récompense" className="max-h-56 w-fit rounded-bouton object-contain" />
      )}
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => choisir(e.target.files?.[0])} />
      <div className="flex gap-2">
        <button type="button" className="bouton bouton-secondaire flex-1" disabled={etat === "envoi"} onClick={() => input.current?.click()}>
          {etat === "envoi" ? "Envoi de la photo…" : apercu ? "Changer la photo" : "Prendre une photo"}
        </button>
        {apercu && (
          <button
            type="button"
            className="bouton bouton-secondaire"
            onClick={() => {
              setChemin("");
              setApercu(null);
            }}
          >
            Retirer
          </button>
        )}
      </div>
      {etat === "erreur" && <p role="alert" className="font-bold text-alerte">La photo n&apos;a pas pu être envoyée. Réessayez.</p>}
    </div>
  );
}
