"use client";

export function BoutonImprimer({ libelle = "Imprimer" }: { libelle?: string }) {
  return (
    <button type="button" className="bouton" onClick={() => window.print()}>
      {libelle}
    </button>
  );
}
