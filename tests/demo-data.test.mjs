import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDb, runAs, sql } from "./helpers.mjs";

test("demo data covers every product", async () => {
  const db = await freshDb();
  await db.exec(sql("local/demo_data.sql"));
  assert.equal((await runAs(db)("anon", null, "select distinct product_id from public.price_overview()")).length, 169);
});
