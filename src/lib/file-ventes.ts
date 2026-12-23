/**
 * File des ventes en attente d'envoi (hors ligne léger).
 * Chaque vente est d'abord écrite dans la file, puis envoyée. Son identifiant (client_id)
 * est créé une seule fois sur l'appareil : si un envoi est rejoué, la base le reconnaît
 * et ne compte pas la vente deux fois.
 */

import type { Mode } from "./modes";

/** article_id : formule de cartons ou produit de la buvette, selon la caisse. */
export type LigneEnAttente = { article_id: string; quantite: number; libelle: string; prix_cents: number };

export type VenteEnAttente = {
  client_id: string;
  caisse: "cartons" | "buvette";
  mode: Mode;
  lignes: LigneEnAttente[];
  vendu_le: string;
  total_cents: number;
};

export type Stockage = {
  lister(): Promise<VenteEnAttente[]>;
  ajouter(v: VenteEnAttente): Promise<void>;
  retirer(clientId: string): Promise<void>;
};

/** Résultat d'un envoi : enregistrée (ou déjà enregistrée), refusée définitivement, ou réseau indisponible. */
export type ResultatEnvoi = { statut: "ok"; id: string } | { statut: "rejet"; message: string } | { statut: "reseau" };

export function nouvelleVente(
  caisse: VenteEnAttente["caisse"],
  mode: VenteEnAttente["mode"],
  lignes: LigneEnAttente[],
  maintenant: Date = new Date(),
  uuid: () => string = () => crypto.randomUUID(),
): VenteEnAttente {
  return {
    client_id: uuid(),
    caisse,
    mode,
    lignes,
    vendu_le: maintenant.toISOString(),
    total_cents: lignes.reduce((n, l) => n + l.prix_cents * l.quantite, 0),
  };
}

/**
 * Envoie les ventes en attente, dans l'ordre. S'arrête à la première erreur réseau
 * (les suivantes restent dans la file). Une vente refusée par le serveur est retirée et signalée.
 */
export async function viderFile(
  stockage: Stockage,
  envoyer: (v: VenteEnAttente) => Promise<ResultatEnvoi>,
): Promise<{ envoyees: { client_id: string; id: string }[]; rejetees: { vente: VenteEnAttente; message: string }[]; restantes: number }> {
  const envoyees: { client_id: string; id: string }[] = [];
  const rejetees: { vente: VenteEnAttente; message: string }[] = [];
  const file = await stockage.lister();
  for (const vente of file) {
    let r: ResultatEnvoi;
    try {
      r = await envoyer(vente);
    } catch {
      r = { statut: "reseau" };
    }
    if (r.statut === "reseau") break;
    await stockage.retirer(vente.client_id);
    if (r.statut === "ok") envoyees.push({ client_id: vente.client_id, id: r.id });
    else rejetees.push({ vente, message: r.message });
  }
  return { envoyees, rejetees, restantes: (await stockage.lister()).length };
}

/** Stockage en mémoire (tests). */
export function stockageMemoire(initial: VenteEnAttente[] = []): Stockage {
  const ventes = [...initial];
  return {
    async lister() {
      return [...ventes].sort((a, b) => a.vendu_le.localeCompare(b.vendu_le));
    },
    async ajouter(v) {
      if (!ventes.some((x) => x.client_id === v.client_id)) ventes.push(v);
    },
    async retirer(id) {
      const i = ventes.findIndex((x) => x.client_id === id);
      if (i >= 0) ventes.splice(i, 1);
    },
  };
}

/** Stockage IndexedDB du navigateur : survit à un rechargement ou à la fermeture de l'onglet. */
export function stockageIndexedDb(nomBase = "fete-asso", nomTable = "ventes_en_attente"): Stockage {
  const ouvrir = () =>
    new Promise<IDBDatabase>((ok, ko) => {
      const req = indexedDB.open(nomBase, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(nomTable, { keyPath: "client_id" });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ko(req.error);
    });
  const transaction = async <T,>(mode: IDBTransactionMode, action: (t: IDBObjectStore) => IDBRequest<T>) => {
    const db = await ouvrir();
    return new Promise<T>((ok, ko) => {
      const req = action(db.transaction(nomTable, mode).objectStore(nomTable));
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ko(req.error);
    }).finally(() => db.close());
  };
  return {
    async lister() {
      const toutes = await transaction<VenteEnAttente[]>("readonly", (t) => t.getAll());
      return toutes.sort((a, b) => a.vendu_le.localeCompare(b.vendu_le));
    },
    async ajouter(v) {
      await transaction("readwrite", (t) => t.put(v));
    },
    async retirer(id) {
      await transaction("readwrite", (t) => t.delete(id));
    },
  };
}
