// Which kind of a product was bought. The names must stay the department's own, so the two lists match.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { GOV_GOODS } from "../lib/gov-prices.ts";
import { freshDb, runAs } from "./helpers.mjs";

const A = "00000000-0000-4000-8000-00000000000a";
let db, as;
before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.query("insert into auth.users values ($1)", [A]);
});

const submit = (product, total, kind) => as("authenticated", A,
  "select public.submit_price(p_product => $1, p_district => 'dhaka', p_quantity => 1, p_total => $2, p_kind => $3)", [product, total, kind]);

test("the choices are the department's, for every product that has more than one", async () => {
  const rows = await as("anon", null, "select * from public.list_kinds()");
  const ours = Object.fromEntries([...Map.groupBy(rows, (k) => k.product_id)].map(([p, ks]) => [p, ks.map((k) => [k.id, k.name_bn])]));
  const theirs = Object.fromEntries(Object.entries(GOV_GOODS)
    .filter(([, goods]) => new Set(goods.map(([, , name]) => name)).size > 1)
    .map(([p, goods]) => [p, goods.map(([id, , name]) => [id, name])]));
  assert.deepEqual(ours, theirs);
});

test("a kind is kept with the price, may be left out, and must belong to the product", async () => {
  await submit("mota-chal", 50, 604);
  await submit("mota-chal", 54, 604);
  await submit("mota-chal", 60, null);
  await assert.rejects(submit("alu", 30, 604), /UNKNOWN_KIND/);
  await assert.rejects(submit("alu", 30, 1), /UNKNOWN_KIND/);
  const name = GOV_GOODS["mota-chal"].find(([id]) => id === 604)[2];
  for (const [role, user, from] of [["anon", null, "recent_reports('mota-chal')"], ["authenticated", A, "my_reports()"]])
    assert.deepEqual((await as(role, user, `select kind_bn from public.${from}`)).map((r) => r.kind_bn), [null, name, name]);
  assert.deepEqual(await as("anon", null, "select * from public.kind_prices('mota-chal', 'dhaka')"), [{ kind: 604, name_bn: name, median: 52, reports: 2 }]);
  assert.deepEqual(await as("anon", null, "select * from public.kind_prices('mota-chal', 'khulna')"), []);
});

test("the table itself is closed", async () => {
  await assert.rejects(as("authenticated", A, "select * from public.product_kinds"), /permission denied/);
});
