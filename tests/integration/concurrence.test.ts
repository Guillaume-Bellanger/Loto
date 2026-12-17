import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type pg from "pg";
import { commeUtilisateur, connecter } from "./aide-db";

// Ces tests écrivent dans la base locale puis nettoient tout ce qu'ils ont créé.
let admin: pg.Client;
const ids = { ev: "", b1: "", b2: "", catB: "", recompense: "" };
let evenementAvant: string | null = null;

async function creerMembre(nom: string) {
  const { rows } = await admin.query(
    `insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
     values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $1, now(), '{}', '{}', now(), now())
     returning id`,
    [`${nom}-${Date.now()}@test.local`],
  );
  await admin.query("insert into public.profils (id, nom, role) values ($1, $2, 'benevole')", [rows[0].id, nom]);
  return rows[0].id as string;
}

beforeAll(async () => {
  admin = await connecter();
  evenementAvant = (await admin.query("select evenement_courant_id from public.reglages")).rows[0].evenement_courant_id;
  ids.ev = (await admin.query("insert into public.evenements (nom) values ('Test concurrence') returning id")).rows[0].id;
  await admin.query("update public.reglages set evenement_courant_id = $1", [ids.ev]);
  ids.catB = (await admin.query("select id from public.categories where lettre = 'B'")).rows[0].id;
  ids.b1 = await creerMembre("Bénévole 1");
  ids.b2 = await creerMembre("Bénévole 2");
  ids.recompense = (
    await admin.query(
      "insert into public.recompenses (evenement_id, nom, categorie_id, quantite) values ($1, 'Vin', $2, 1) returning id",
      [ids.ev, ids.catB],
    )
  ).rows[0].id;
});

afterAll(async () => {
  await admin.query("update public.reglages set evenement_courant_id = $1", [evenementAvant]);
  await admin.query("delete from public.enveloppes where evenement_id = $1", [ids.ev]);
  await admin.query("delete from public.evenements where id = $1", [ids.ev]);
  await admin.query("delete from auth.users where id = any($1)", [[ids.b1, ids.b2]]);
  await admin.end();
});

describe("claim_envelope en parallèle", () => {
  it("un seul des deux bénévoles obtient la remise", async () => {
    const code = (await admin.query("select code from public.enveloppes where recompense_id = $1", [ids.recompense]))
      .rows[0].code as string;

    const c1 = await connecter();
    const c2 = await connecter();
    try {
      await commeUtilisateur(c1, ids.b1);
      await commeUtilisateur(c2, ids.b2);

      // c1 prend le verrou sans valider ; c2 se lance pendant ce temps et doit attendre.
      const r1 = await c1.query("select public.claim_envelope($1) as r", [code]);
      const attenteC2 = c2.query("select public.claim_envelope($1) as r", [code]);
      await new Promise((ok) => setTimeout(ok, 200));
      await c1.query("commit");
      const r2 = await attenteC2;
      await c2.query("commit");

      const statuts = [r1.rows[0].r.statut, r2.rows[0].r.statut].sort();
      expect(statuts).toEqual(["deja_remise", "ok"]);
      expect(r2.rows[0].r.remise_par_nom).toBe("Bénévole 1");
    } finally {
      await c1.end();
      await c2.end();
    }
  });

  it("vingt remises simultanées du même code : une seule réussit", async () => {
    await admin.query("update public.recompenses set quantite = 2 where id = $1", [ids.recompense]);
    const { rows } = await admin.query(
      "select code from public.enveloppes where recompense_id = $1 and statut <> 'remise'",
      [ids.recompense],
    );
    const code = rows[0].code as string;

    const clients = await Promise.all(Array.from({ length: 20 }, connecter));
    try {
      const resultats = await Promise.all(
        clients.map(async (c, i) => {
          await commeUtilisateur(c, i % 2 ? ids.b1 : ids.b2);
          const r = await c.query("select public.claim_envelope($1) as r", [code]);
          await c.query("commit");
          return r.rows[0].r.statut as string;
        }),
      );
      expect(resultats.filter((s) => s === "ok")).toHaveLength(1);
      expect(resultats.filter((s) => s === "deja_remise")).toHaveLength(19);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });
});

describe("numérotation en parallèle", () => {
  it("dix récompenses créées en même temps dans la même catégorie ont des numéros distincts", async () => {
    const clients = await Promise.all(Array.from({ length: 10 }, connecter));
    try {
      await Promise.all(
        clients.map(async (c, i) => {
          await commeUtilisateur(c, ids.b1);
          await c.query(
            "insert into public.recompenses (evenement_id, nom, categorie_id, quantite) values ($1, $2, $3, 3)",
            [ids.ev, `Lot ${i}`, ids.catB],
          );
          await c.query("commit");
        }),
      );
      const { rows } = await admin.query(
        "select count(*)::int as total, count(distinct numero)::int as distincts, max(numero) as max from public.enveloppes where evenement_id = $1 and lettre = 'B'",
        [ids.ev],
      );
      expect(rows[0].total).toBe(rows[0].distincts);
      expect(rows[0].total).toBe(32);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });
});

describe("vente rejouée depuis la file hors ligne", () => {
  it("dix envois simultanés de la même vente ne créent qu'une vente", async () => {
    const formule = (
      await admin.query("insert into public.formules_cartons (nom, nb_cartons, prix_cents) values ('Test concurrence', 3, 1000) returning id")
    ).rows[0].id as string;
    const clientId = crypto.randomUUID();
    const clients = await Promise.all(Array.from({ length: 10 }, connecter));
    try {
      const resultats = await Promise.all(
        clients.map(async (c) => {
          await commeUtilisateur(c, ids.b1);
          const r = await c.query("select public.enregistrer_vente($1, 'cartons', 'especes', $2::jsonb) as r", [
            clientId,
            JSON.stringify([{ formule_id: formule, quantite: 1 }]),
          ]);
          await c.query("commit");
          return r.rows[0].r as { deja_enregistree: boolean };
        }),
      );
      const { rows } = await admin.query("select count(*)::int as n from public.ventes where client_id = $1", [clientId]);
      expect(rows[0].n).toBe(1);
      expect(resultats.filter((r) => !r.deja_enregistree)).toHaveLength(1);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
      await admin.query("delete from public.ventes where client_id = $1", [clientId]);
      await admin.query("delete from public.formules_cartons where id = $1", [formule]);
    }
  });

  it("dix envois simultanés de la même vente de buvette ne décomptent le stock qu'une fois", async () => {
    const produit = (
      await admin.query("insert into public.produits (evenement_id, nom, prix_cents, stock) values ($1, 'Coca test', 150, 50) returning id", [ids.ev])
    ).rows[0].id as string;
    const clientId = crypto.randomUUID();
    const clients = await Promise.all(Array.from({ length: 10 }, connecter));
    try {
      await Promise.all(
        clients.map(async (c) => {
          await commeUtilisateur(c, ids.b2);
          await c.query("select public.enregistrer_vente($1, 'buvette', 'cb', $2::jsonb)", [
            clientId,
            JSON.stringify([{ produit_id: produit, quantite: 3 }]),
          ]);
          await c.query("commit");
        }),
      );
      const { rows } = await admin.query("select stock from public.produits where id = $1", [produit]);
      expect(rows[0].stock).toBe(47);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
      await admin.query("delete from public.ventes where client_id = $1", [clientId]);
    }
  });
});
