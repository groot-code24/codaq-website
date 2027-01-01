import { readdir, readFile } from "node:fs/promises";

const folder = new URL("../db/migrations/", import.meta.url);

/** The migrations in order, each split into single statements. */
export async function readMigrations() {
  const names = (await readdir(folder)).filter((name) => name.endsWith(".sql")).sort();
  return Promise.all(
    names.map(async (name) => {
      const text = (await readFile(new URL(name, folder), "utf8")).replaceAll("\r\n", "\n");
      return { name, statements: text.split(/^--> next$/m).map((s) => s.trim()).filter(Boolean) };
    }),
  );
}

/** Runs what has not run yet. Each file goes in whole or not at all. Returns the names it ran. */
export async function migrate(sql) {
  await sql.query(
    "create table if not exists public.schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const applied = async (name) =>
    (await sql.query("select name from public.schema_migrations where name = $1", [name])).length > 0;
  const ran = [];
  for (const { name, statements } of await readMigrations()) {
    if (await applied(name)) continue;
    try {
      await sql.transaction([
        sql.query("insert into public.schema_migrations (name) values ($1)", [name]),
        ...statements.map((statement) => sql.query(statement)),
      ]);
      ran.push(name);
    } catch (error) {
      // Two deployments at once: the other one got there first.
      if (!(await applied(name))) throw error;
    }
  }
  return ran;
}
