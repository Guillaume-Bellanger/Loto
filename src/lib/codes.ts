/** Alphabet du suffixe aléatoire : lettres sans O, I, L (identique à la base). */
export const ALPHABET_SUFFIXE = "ABCDEFGHJKMNPQRSTUVWXYZ";

export const FORMAT_CODE = /^[A-Z][0-9]+-[ABCDEFGHJKMNPQRSTUVWXYZ]{3}$/;

/** Saisie libre vers code canonique (même règle que public.normaliser_code). */
export function normaliserCode(saisie: string): string {
  const v = saisie.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^([A-Z][0-9]+)([A-Z]{3})$/.exec(v);
  return m ? `${m[1]}-${m[2]}` : v;
}

export function codeValide(code: string): boolean {
  return FORMAT_CODE.test(code);
}

/**
 * Mise en forme pendant la frappe : majuscules, tiret ajouté dès qu'une lettre suit les chiffres.
 * Les caractères impossibles à la position courante sont ignorés.
 */
export function formaterSaisie(saisie: string): string {
  const brut = saisie.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let lettre = "";
  let chiffres = "";
  let suffixe = "";
  for (const c of brut) {
    if (!lettre) {
      if (/[A-Z]/.test(c)) lettre = c;
    } else if (!suffixe && /[0-9]/.test(c)) {
      if (chiffres.length < 4) chiffres += c;
    } else if (chiffres && /[A-Z]/.test(c) && suffixe.length < 3) {
      suffixe += c;
    }
  }
  return lettre + chiffres + (suffixe ? `-${suffixe}` : "");
}

/** Étape de saisie suivante, pour adapter le clavier à l'écran. */
export function etapeSaisie(code: string): "lettre" | "chiffres" | "suffixe" | "complet" {
  if (code.length === 0) return "lettre";
  if (!code.includes("-")) return "chiffres";
  return code.split("-")[1].length >= 3 ? "complet" : "suffixe";
}

/** Contenu du QR code : le code seul (lu ensuite par la caméra). */
export function contenuQr(code: string): string {
  return code;
}
