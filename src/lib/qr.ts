import "server-only";
import QRCode from "qrcode";

/** QR code en SVG (marge minimale, correction moyenne : lisible même un peu froissé). */
export function qrSvg(contenu: string): Promise<string> {
  return QRCode.toString(contenu, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#000000", light: "#ffffff" } });
}
