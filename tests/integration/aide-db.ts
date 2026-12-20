import pg from "pg";

export const URL_DB = process.env.DATABASE_URL_TEST ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export async function connecter() {
  const client = new pg.Client({ connectionString: URL_DB });
  await client.connect();
  return client;
}

/** Ouvre une transaction en tant que l'utilisateur donné (comme le ferait l'API Supabase). */
export async function commeUtilisateur(client: pg.Client, userId: string) {
  await client.query("begin");
  await client.query("select set_config('request.jwt.claims', $1, true)", [
    JSON.stringify({ sub: userId, role: "authenticated" }),
  ]);
  await client.query("set local role authenticated");
}
