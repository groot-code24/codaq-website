import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import { emptyDatabase, neonFor, openDatabase } from "../support/database";

let db: PGlite;
beforeAll(async () => void (db = await openDatabase()));
afterAll(() => db.close());
beforeEach(() => db.exec("reset role; truncate public.waitlist, public.waitlist_attempts"));

async function begin(email: string, token: string, { role = null as string | null, ip = "ip" } = {}) {
  const { rows } = await db.query<{ outcome: string; entry_id: string | null }>(
    "select * from public.waitlist_begin($1, $2, $3, 'v1', $4, $5)",
    [email, role, token, `key:${email}`, ip],
  );
  return rows[0]!;
}
const confirm = async (token: string) =>
  (await db.query<{ entry_id: string; entry_email: string }>("select * from public.waitlist_confirm($1)", [token])).rows[0] ?? null;
const all = async () =>
  (await db.query<{ status: string; role: string | null; token_hash: string | null; hours: number }>(
    "select *, extract(epoch from token_expires_at - now()) / 3600 as hours from public.waitlist",
  )).rows;

describe("waitlist SQL", () => {
  it("saves a pending record whose link lasts 48 hours", async () => {
    expect((await begin("a@x.io", "t1", { role: "owner" })).outcome).toBe("pending");
    const [row] = await all();
    expect(row).toMatchObject({ status: "pending", role: "owner", token_hash: "t1" });
    expect(Number(row!.hours)).toBeGreaterThan(47.9);
    expect(Number(row!.hours)).toBeLessThanOrEqual(48);
  });

  it("confirms once only", async () => {
    const { entry_id } = await begin("a@x.io", "t1");
    expect(await confirm("wrong")).toBeNull();
    expect(await confirm("t1")).toEqual({ entry_id, entry_email: "a@x.io" });
    expect(await confirm("t1")).toBeNull();
    expect((await all())[0]).toMatchObject({ status: "confirmed", token_hash: null });
  });

  it("refuses an expired link", async () => {
    await begin("a@x.io", "t1");
    await db.exec("update public.waitlist set token_expires_at = now() - interval '1 second'");
    expect(await confirm("t1")).toBeNull();
  });

  it("replaces the token when asked again, keeping one record and the role", async () => {
    const first = await begin("a@x.io", "t1", { role: "owner" });
    const second = await begin("a@x.io", "t2");
    expect(second.entry_id).toBe(first.entry_id);
    expect(await confirm("t1")).toBeNull();
    expect(await confirm("t2")).not.toBeNull();
    expect((await all())[0]!.role).toBe("owner");
  });

  it("never changes a confirmed record", async () => {
    const { entry_id } = await begin("a@x.io", "t1", { role: "owner" });
    await confirm("t1");
    expect(await begin("a@x.io", "t2", { role: "other" })).toEqual({ outcome: "already_confirmed", entry_id });
    expect((await all())[0]).toMatchObject({ status: "confirmed", role: "owner", token_hash: null });
  });

  it("limits an address to 3 an hour, then lets it try again", async () => {
    for (let i = 0; i < 3; i++) expect((await begin("a@x.io", `t${i}`, { ip: `ip${i}` })).outcome).toBe("pending");
    expect((await begin("a@x.io", "t9", { ip: "ip9" })).outcome).toBe("limited");
    expect((await all())[0]!.token_hash).toBe("t2");
    await db.exec("update public.waitlist_attempts set created_at = now() - interval '61 minutes'");
    expect((await begin("a@x.io", "t9")).outcome).toBe("pending");
  });

  it("limits an IP to 10 an hour across addresses", async () => {
    for (let i = 0; i < 10; i++) expect((await begin(`a${i}@x.io`, `t${i}`)).outcome).toBe("pending");
    expect((await begin("b@x.io", "tb")).outcome).toBe("limited");
    expect((await begin("b@x.io", "tb", { ip: "other" })).outcome).toBe("pending");
  });

  it("cleans up old attempts and long-unconfirmed sign-ups, but nobody confirmed", async () => {
    await begin("old@x.io", "t1");
    await begin("yes@x.io", "t2");
    await confirm("t2");
    await db.exec(`update public.waitlist_attempts set created_at = now() - interval '61 minutes';
      update public.waitlist set token_expires_at = now() - interval '31 days' where status = 'pending';
      select public.waitlist_cleanup()`);
    expect((await db.query("select 1 from public.waitlist_attempts")).rows).toHaveLength(0);
    expect((await all()).map((r) => r.status)).toEqual(["confirmed"]);
  });

  it("removes the record, and removing twice is harmless", async () => {
    const { entry_id } = await begin("a@x.io", "t1");
    for (let i = 0; i < 2; i++) await db.query("select public.waitlist_remove($1)", [entry_id]);
    expect(await all()).toHaveLength(0);
  });

  it("lists confirmed people with a step open, after ten minutes, until both are marked", async () => {
    const open = async () => (await db.query("select * from public.waitlist_unfinished(50)")).rows;
    await begin("pending@x.io", "t0");
    const { entry_id } = await begin("a@x.io", "t1");
    await confirm("t1");
    expect(await open()).toEqual([]);
    await db.exec("update public.waitlist set confirmed_at = now() - interval '11 minutes' where status = 'confirmed'");
    expect(await open()).toEqual([{ entry_id, entry_email: "a@x.io", welcomed: false, on_newsletter: false }]);
    await db.query("select public.waitlist_mark($1, 'welcome')", [entry_id]);
    expect(await open()).toMatchObject([{ welcomed: true, on_newsletter: false }]);
    await db.query("select public.waitlist_mark($1, 'newsletter')", [entry_id]);
    expect(await open()).toEqual([]);
    expect((await db.query("select * from public.waitlist_find($1)", [entry_id])).rows).toEqual([{ entry_email: "a@x.io", on_newsletter: true }]);
  });

  it("shuts every other role out of tables and functions", async () => {
    await db.exec("create role visitor nologin; grant usage on schema public to visitor; set role visitor");
    await expect(db.query("select * from public.waitlist")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from public.waitlist_attempts")).rejects.toThrow(/permission denied/);
    await expect(begin("a@x.io", "t1")).rejects.toThrow(/permission denied/);
    await expect(confirm("t1")).rejects.toThrow(/permission denied/);
    await expect(db.query("select public.waitlist_remove(gen_random_uuid())")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from pg_policies");
    expect(rows[0]!.n).toBe(0);
  });
});

describe("migrations", () => {
  it("run once, and again without harm", async () => {
    const fresh = await emptyDatabase();
    expect(await migrate(neonFor(fresh))).toEqual(["0001_waitlist.sql"]);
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
