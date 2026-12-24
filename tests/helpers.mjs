import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export const sql = (p) => readFileSync(new URL(`../supabase/${p}`, import.meta.url), "utf8");

// The real migrations, in an in-memory Postgres.
export async function freshDb() {
  const db = new PGlite();
  await db.exec(sql("local/bootstrap.sql"));
  for (const f of readdirSync(new URL("../supabase/migrations", import.meta.url)).sort())
    await db.exec(sql(`migrations/${f}`));
  return db;
}

export const runAs = (db) => (role, user, query, params = []) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query(query, params)).rows;
  });
