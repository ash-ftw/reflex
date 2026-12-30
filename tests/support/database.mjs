// The real migrations on an in-memory Postgres, with the parts of Supabase they rely on.
import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";

const MIGRATIONS = new URL("../../supabase/migrations/", import.meta.url);

const SUPABASE_BASE = `
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email TEXT UNIQUE, password TEXT,
  raw_user_meta_data JSONB DEFAULT '{}', created_at TIMESTAMPTZ DEFAULT now());
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS
  $$ SELECT (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
-- Supabase grants these by default, so the migrations must revoke what they don't want.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
CREATE PUBLICATION supabase_realtime;
`;

export async function createDatabase({ upTo } = {}) {
  const db = new PGlite();
  await db.exec(SUPABASE_BASE);
  const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (upTo && f >= upTo) break;
    await db.exec(await readFile(new URL(f, MIGRATIONS), "utf8"));
  }
  return db;
}

/** Runs `fn` as PostgREST would for this user: the authenticated role plus their JWT claims. */
export function asUser(db, userId, fn) {
  return db.transaction(async (tx) => {
    await tx.query("SELECT set_config('request.jwt.claims', $1, true)", [
      userId ? JSON.stringify({ sub: userId }) : "",
    ]);
    await tx.exec(`SET LOCAL ROLE ${userId ? "authenticated" : "anon"}`);
    return fn(tx);
  });
}
