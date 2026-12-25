"use client";

import { useState } from "react";

/** Partage un lien (feuille de partage du téléphone) ou, à défaut, le copie. */
export function BoutonPartager({ lien, texte, className = "bouton" }: { lien: string; texte: string; className?: string }) {
  const [copie, setCopie] = useState(false);

  async function partager() {
    if (navigator.share) {
      await navigator.share({ title: "Invitation", text: texte, url: lien }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
    }
  }

  return (
    <button type="button" className={className} onClick={partager}>
      {copie ? "Lien copié" : "Envoyer le lien"}
    </button>
  );
}
