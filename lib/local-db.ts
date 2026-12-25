import "server-only";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";

// Development stand-in for Supabase: an embedded Postgres running the same migrations.
const store = globalThis as unknown as { bazarDb?: Promise<PGlite> };

async function open() {
  const { PGlite } = await import("@electric-sql/pglite");
  const sqlDir = path.join(process.cwd(), "supabase");
  const read = (f: string) => readFileSync(path.join(sqlDir, f), "utf8");
  const dataDir = path.join(process.cwd(), ".data", "db");
  const isNew = !existsSync(dataDir);
  mkdirSync(path.dirname(dataDir), { recursive: true });
  const db = new PGlite(dataDir);
  if (isNew) await db.exec(read("local/bootstrap.sql") + "create table auth.applied (name text primary key);");
  const done = new Set((await db.query<{ name: string }>("select name from auth.applied")).rows.map((r) => r.name));
  const files = [
    ...readdirSync(path.join(sqlDir, "migrations")).filter((f) => f.endsWith(".sql")).sort().map((f) => `migrations/${f}`),
    "local/demo_data.sql", "local/demo_visits.sql",
  ];
  for (const f of files) {
    if (done.has(f)) continue;
    await db.transaction(async (tx) => {
      await tx.exec(read(f));
      await tx.query("insert into auth.applied values ($1)", [f]);
    });
  }
  return db;
}

export async function localRpc(fn: string, args: Record<string, unknown>, user: string | null) {
  const db = await (store.bazarDb ??= open());
  const names = Object.keys(args);
  const call = `select * from public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")})`;
  return db.transaction(async (tx) => {
    if (user) await tx.query("insert into auth.users values ($1) on conflict do nothing", [user]);
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query(call, Object.values(args))).rows;
  });
}
