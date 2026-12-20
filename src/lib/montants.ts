/** "12,50 €", "12.5", "12" vers centimes. Renvoie null si vide, NaN si illisible. */
export function eurosVersCentimes(saisie: string | null | undefined): number | null {
  if (saisie == null) return null;
  const nettoye = saisie.replace(/[€\s\u00a0\u202f]/g, "").replace(",", ".");
  if (nettoye === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(nettoye)) return Number.NaN;
  return Math.round(Number(nettoye) * 100);
}

const formatEuros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const formatEurosRond = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function centimesVersEuros(centimes: number | null | undefined): string {
  if (centimes == null) return "";
  return centimes % 100 === 0 ? formatEurosRond.format(centimes / 100) : formatEuros.format(centimes / 100);
}

/** Valeur pour un champ de saisie : 1250 vers "12,50". */
export function centimesVersSaisie(centimes: number | null | undefined): string {
  if (centimes == null) return "";
  return centimes % 100 === 0 ? String(centimes / 100) : (centimes / 100).toFixed(2).replace(".", ",");
}
