import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../../scripts/migrate.mjs";

interface Asked {
  query: string;
  params?: unknown[];
}

/** An empty Postgres, in memory. */
export const emptyDatabase = () => PGlite.create();

/** The same, with the real migrations, run by the real migration code. */
export async function openDatabase(): Promise<PGlite> {
  const db = await emptyDatabase();
  await migrate(neonFor(db));
  return db;
}

/** The two parts of Neon's driver that the migration code uses, on top of the database in memory. */
export function neonFor(db: PGlite) {
  return {
    query: (query: string, params: unknown[] = []) => ({
      query,
      params,
      then: (resolve: (rows: unknown[]) => void, reject: (error: unknown) => void) =>
        void db.query(query, params).then(({ rows }) => resolve(rows), reject),
    }),
    transaction: (asked: Asked[]) =>
      db.transaction(async (tx) => {
        for (const { query, params } of asked) await tx.query(query, params);
      }),
  };
}
