import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { freshDb } from "./helpers.mjs";

test("every product has a picture", async () => {
  const { rows } = await (await freshDb()).query("select coalesce(picture, id) as id from public.products");
  const missing = rows.filter((r) => !existsSync(new URL(`../public/products/${r.id}.svg`, import.meta.url)));
  assert.deepEqual(missing, []);
});
