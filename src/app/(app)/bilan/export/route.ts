import { exigerBureau } from "@/lib/auth";
import { MODES, NOM_MODE } from "@/lib/bilan";
import { lireContexte } from "@/lib/contexte";
import { celluleCsv } from "@/lib/csv";
import { lireBilan } from "@/lib/donnees-bilan";

/** Montant pour un tableur français : 12,50 (sans symbole, pour rester un nombre). */
const euros = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
const ligne = (cellules: (string | number | null | undefined)[]) => cellules.map(celluleCsv).join(";");
const NOM_CAISSE = { cartons: "Cartons de loto", buvette: "Buvette" } as const;
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "Europe/Paris" });
const heure = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short", timeZone: "Europe/Paris" });

function nomFichier(nom: string, type: string) {
  const propre = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return `${type}-${propre || "evenement"}.csv`;
}

export async function GET(requete: Request) {
  await exigerBureau();
  const { evenement } = await lireContexte();
  if (!evenement) return new Response("Aucun événement en cours.", { status: 404 });
  const fichier = new URL(requete.url).searchParams.get("fichier") ?? "bilan";
  const { bilan, ventes, reservations } = await lireBilan(evenement);
  const lignes: string[] = [];

  if (fichier === "ventes") {
    lignes.push(ligne(["Date", "Heure", "Caisse", "Mode de paiement", "Article", "Quantité", "Prix unitaire (€)", "Montant (€)", "Annulée", "Vendu par"]));
    for (const v of ventes) {
      const quand = new Date(v.vendu_le);
      for (const l of v.lignes_vente) {
        lignes.push(
          ligne([
            date.format(quand),
            heure.format(quand),
            NOM_CAISSE[v.caisse],
            NOM_MODE[v.mode_paiement],
            l.libelle,
            l.quantite,
            euros(l.prix_unitaire_cents),
            euros(l.prix_unitaire_cents * l.quantite),
            v.annulee ? "oui" : "non",
            v.cree_par_nom,
          ]),
        );
      }
    }
  } else if (fichier === "repas") {
    // Sans téléphone ni mail : le trésorier n'en a pas besoin.
    lignes.push(ligne(["Réservation", "Couverts", "Montant (€)", "Payé", "Mode de paiement", "Paiement noté par", "Arrivé"]));
    for (const r of reservations) {
      lignes.push(
        ligne([r.nom, r.couverts, euros(r.montant_cents), r.paye ? "oui" : "non", r.mode_paiement ? NOM_MODE[r.mode_paiement] : "", r.paye_par_nom, r.arrive ? "oui" : "non"]),
      );
    }
  } else {
    lignes.push(ligne(["Événement", evenement.nom]));
    lignes.push(ligne(["Date", evenement.date_evenement ? date.format(new Date(evenement.date_evenement)) : ""]));
    lignes.push("");
    lignes.push(
      ligne(["Recettes", "Détail", ...MODES.map((m) => `${NOM_MODE[m]} (€)`), "Sans mode connu (€)", "Total (€)", "Offert, hors recettes (€)"]),
    );
    for (const s of bilan.sources) {
      lignes.push(
        ligne([s.nom, s.detail, ...MODES.map((m) => euros(s.parMode?.[m] ?? 0)), euros(s.nonVentileCents), euros(s.totalCents), euros(s.offertCents)]),
      );
    }
    lignes.push(
      ligne(["Total", "", ...MODES.map((m) => euros(bilan.parMode[m])), euros(bilan.nonVentileCents), euros(bilan.totalCents), euros(bilan.offertCents)]),
    );
    lignes.push(ligne(["Repas réservés non payés", "", ...MODES.map(() => ""), "", euros(bilan.repasAEncaisserCents)]));
    lignes.push("");
    lignes.push(ligne(["Lots distribués", "Nombre", "Valeur estimée (€)", "Lots sans valeur"]));
    lignes.push(ligne(["Tombola", bilan.lots.tombola.nombre, euros(bilan.lots.tombola.valeurCents), bilan.lots.tombola.sansValeur]));
    lignes.push(ligne(["Loto", bilan.lots.loto.nombre, euros(bilan.lots.loto.valeurCents), bilan.lots.loto.sansValeur]));
    lignes.push(ligne(["Total", bilan.lots.nombre, euros(bilan.lots.valeurCents), bilan.lots.tombola.sansValeur + bilan.lots.loto.sansValeur]));
  }

  const type = fichier === "ventes" || fichier === "repas" ? fichier : "bilan";
  // BOM UTF-8 pour qu'Excel lise bien les accents.
  return new Response(`\uFEFF${lignes.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomFichier(evenement.nom, type)}"`,
      "Cache-Control": "no-store",
    },
  });
}
