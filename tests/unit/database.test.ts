import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import { emptyDatabase, neonFor, openDatabase } from "../support/database";

let db: PGlite;
beforeAll(async () => void (db = await openDatabase()));
afterAll(() => db.close());
beforeEach(() => db.exec("reset role; truncate public.waitlist, public.waitlist_attempts"));

async function join(email: string, { role = null as string | null, ip = "ip" } = {}) {
  const { rows } = await db.query<{ outcome: string; entry_id: string | null }>(
    "select * from public.waitlist_join($1, $2, 'v1', $3, $4)",
    [email, role, `key:${email}`, ip],
  );
  return rows[0]!;
}
const all = async () => (await db.query<{ email: string; role: string | null }>("select * from public.waitlist")).rows;

describe("waitlist SQL", () => {
  it("joins at once", async () => {
    const { outcome, entry_id } = await join("a@x.io", { role: "owner" });
    expect(outcome).toBe("joined");
    expect(await all()).toMatchObject([{ id: entry_id, email: "a@x.io", role: "owner", welcomed_at: null, newsletter_at: null }]);
  });

  it("never changes a record that is there", async () => {
    const { entry_id } = await join("a@x.io", { role: "owner" });
    expect(await join("a@x.io", { role: "other" })).toEqual({ outcome: "already_joined", entry_id });
    expect(await all()).toMatchObject([{ role: "owner" }]);
  });

  it("limits an address to 3 an hour, then lets it try again", async () => {
    for (let i = 0; i < 3; i++) expect((await join("a@x.io", { ip: `ip${i}` })).outcome).not.toBe("limited");
    expect((await join("a@x.io", { ip: "ip9" })).outcome).toBe("limited");
    await db.exec("update public.waitlist_attempts set created_at = now() - interval '61 minutes'");
    expect((await join("a@x.io")).outcome).toBe("already_joined");
  });

  it("limits an IP to 10 an hour across addresses", async () => {
    for (let i = 0; i < 10; i++) expect((await join(`a${i}@x.io`)).outcome).toBe("joined");
    expect((await join("b@x.io")).outcome).toBe("limited");
    expect((await join("b@x.io", { ip: "other" })).outcome).toBe("joined");
  });

  it("cleans up old attempts, and nobody on the list", async () => {
    await join("old@x.io");
    await db.exec(`update public.waitlist_attempts set created_at = now() - interval '61 minutes';
      update public.waitlist set created_at = now() - interval '2 years';
      select public.waitlist_cleanup()`);
    expect((await db.query("select 1 from public.waitlist_attempts")).rows).toHaveLength(0);
    expect(await all()).toHaveLength(1);
  });

  it("removes the record, and removing twice is harmless", async () => {
    const { entry_id } = await join("a@x.io");
    for (let i = 0; i < 2; i++) await db.query("select public.waitlist_remove($1)", [entry_id]);
    expect(await all()).toHaveLength(0);
  });

  it("lists people with a step open after ten minutes, missing emails first, until both are marked", async () => {
    const open = async () => (await db.query("select * from public.waitlist_unfinished(50)")).rows;
    const mark = (id: string | null, step: string) => db.query("select public.waitlist_mark($1, $2)", [id, step]);
    const older = (await join("older@x.io")).entry_id;
    const { entry_id } = await join("a@x.io");
    expect(await open()).toEqual([]);
    await db.exec("update public.waitlist set created_at = now() - interval '11 minutes'; update public.waitlist set created_at = now() - interval '1 day' where email like 'older%'");
    await mark(older, "welcome");
    expect(await open()).toEqual([
      { entry_id, entry_email: "a@x.io", welcomed: false, on_newsletter: false },
      { entry_id: older, entry_email: "older@x.io", welcomed: true, on_newsletter: false },
    ]);
    for (const id of [older, entry_id]) for (const step of ["welcome", "newsletter"]) await mark(id, step);
    expect(await open()).toEqual([]);
    expect((await db.query("select * from public.waitlist_find($1)", [entry_id])).rows).toEqual([{ entry_email: "a@x.io", on_newsletter: true }]);
  });

  it("shuts every other role out of tables and functions", async () => {
    await db.exec("create role visitor nologin; grant usage on schema public to visitor; set role visitor");
    await expect(db.query("select * from public.waitlist")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from public.waitlist_attempts")).rejects.toThrow(/permission denied/);
    await expect(join("a@x.io")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from public.waitlist_unfinished(1)")).rejects.toThrow(/permission denied/);
    await expect(db.query("select public.waitlist_remove(gen_random_uuid())")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from pg_policies");
    expect(rows[0]!.n).toBe(0);
  });
});

describe("migrations", () => {
  it("run once, and again without harm", async () => {
    const fresh = await emptyDatabase();
    expect(await migrate(neonFor(fresh))).toEqual(["0001_waitlist.sql", "0002_join_at_once.sql"]);
    expect(await migrate(neonFor(fresh))).toEqual([]);
    await fresh.close();
  });

  it("leave nothing behind when one fails", async () => {
    const fresh = await emptyDatabase();
    await fresh.exec("create table public.waitlist_attempts (other int)");
    await expect(migrate(neonFor(fresh))).rejects.toThrow(/already exists/);
    const { rows } = await fresh.query("select to_regclass('public.waitlist') as made, (select count(*)::int from public.schema_migrations) as noted");
    expect(rows).toEqual([{ made: null, noted: 0 }]);
    await fresh.close();
  });
});
