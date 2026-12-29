import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

/** A real Postgres, in memory, with the real migration and Supabase's three roles. */
export async function openDatabase(): Promise<PGlite> {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
  `);
  await db.exec(await readFile(new URL("../../supabase/migrations/0001_waitlist.sql", import.meta.url), "utf8"));
  return db;
}
