import { describe, expect, it } from "vitest";
import { nouvelleVente, stockageMemoire, viderFile, type ResultatEnvoi, type VenteEnAttente } from "@/lib/file-ventes";

const ligne = { formule_id: "f1", quantite: 2, libelle: "1 carton", prix_cents: 500 };

function vente(n: number): VenteEnAttente {
  return nouvelleVente("cartons", "especes", [ligne], new Date(2027, 2, 20, 14, n), () => `id-${n}`);
}

/** Faux serveur qui, comme enregistrer_vente, reconnaît un client_id déjà reçu. */
function fauxServeur() {
  const recues = new Map<string, VenteEnAttente>();
  let reseau = true;
  return {
    recues,
    couper: () => (reseau = false),
    retablir: () => (reseau = true),
    envoyer: async (v: VenteEnAttente): Promise<ResultatEnvoi> => {
      if (!reseau) throw new Error("Failed to fetch");
      if (!recues.has(v.client_id)) recues.set(v.client_id, v);
      return { statut: "ok", id: `serveur-${v.client_id}` };
    },
  };
}

describe("file des ventes hors ligne", () => {
  it("calcule le total et garde un identifiant unique par vente", () => {
    const v = nouvelleVente("cartons", "cb", [ligne, { ...ligne, formule_id: "f3", quantite: 1, prix_cents: 1200 }]);
    expect(v.total_cents).toBe(2200);
    expect(v.client_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(nouvelleVente("cartons", "cb", [ligne]).client_id).not.toBe(v.client_id);
  });

  it("garde les ventes tant que le réseau est coupé, puis les envoie dans l'ordre", async () => {
    const stockage = stockageMemoire();
    const serveur = fauxServeur();
    serveur.couper();
    await stockage.ajouter(vente(2));
    await stockage.ajouter(vente(1));
    expect((await viderFile(stockage, serveur.envoyer)).restantes).toBe(2);
    expect(serveur.recues.size).toBe(0);

    serveur.retablir();
    const r = await viderFile(stockage, serveur.envoyer);
    expect(r.envoyees.map((e) => e.client_id)).toEqual(["id-1", "id-2"]);
    expect(r.restantes).toBe(0);
  });

  it("une vente rejouée (envoi réussi mais réponse perdue) n'est comptée qu'une fois", async () => {
    const serveur = fauxServeur();
    const v = vente(1);
    // Premier envoi : le serveur enregistre, mais la réponse se perd (la vente reste dans la file).
    await serveur.envoyer(v);
    const stockage = stockageMemoire([v]);
    await viderFile(stockage, serveur.envoyer);
    await viderFile(stockage, serveur.envoyer);
    expect(serveur.recues.size).toBe(1);
    expect((await stockage.lister()).length).toBe(0);
  });

  it("une vente refusée par le serveur est retirée et signalée", async () => {
    const stockage = stockageMemoire([vente(1), vente(2)]);
    const r = await viderFile(stockage, async (v) =>
      v.client_id === "id-1" ? { statut: "rejet", message: "Formule de cartons inconnue." } : { statut: "ok", id: "x" },
    );
    expect(r.rejetees.map((x) => x.message)).toEqual(["Formule de cartons inconnue."]);
    expect(r.envoyees).toHaveLength(1);
    expect(r.restantes).toBe(0);
  });

  it("ajouter deux fois la même vente ne la duplique pas", async () => {
    const stockage = stockageMemoire();
    const v = vente(1);
    await stockage.ajouter(v);
    await stockage.ajouter(v);
    expect(await stockage.lister()).toHaveLength(1);
  });
});
