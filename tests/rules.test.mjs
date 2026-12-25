// The rules that protect the data: who can write, what is refused, what is exposed.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { freshDb, runAs, sql } from "./helpers.mjs";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
let db, as;

before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.query("insert into auth.users values ($1), ($2)", [A, B]);
});

const submit = (user, { product = "alu", district = "dhaka", qty = 1, total = 30, ago = 0, market = null, unit = null, kind = null } = {}) =>
  as("authenticated", user,
    "select public.submit_price($1,$2,$3,$4, public.bd_today() - $5::int, $6, $7, $8) as id",
    [product, district, qty, total, ago, market, unit, kind]).then((r) => r[0].id);

test("reference data is complete", async () => {
  assert.equal((await as("anon", null, "select * from public.list_districts()")).length, 64);
  assert.equal((await as("anon", null, "select * from public.list_products()")).length, 169);
});

test("tables cannot be read or written directly", async () => {
  for (const role of ["anon", "authenticated"]) {
    await assert.rejects(as(role, A, "select * from public.price_reports"), /permission denied/);
    await assert.rejects(as(role, A, "update public.products set max_price = 9999"), /permission denied/);
  }
});

test("submitting needs a session", async () => {
  await assert.rejects(as("anon", null, "select public.submit_price('alu','dhaka',1,30)"), /permission denied/);
  await assert.rejects(submit(null), /NOT_SIGNED_IN/);
});

test("bad input is refused", async () => {
  await assert.rejects(submit(A, { total: 3000 }), /PRICE_OUT_OF_RANGE/);
  await assert.rejects(submit(A, { total: 1 }), /PRICE_OUT_OF_RANGE/);
  await assert.rejects(submit(A, { qty: 0 }), /BAD_NUMBER/);
  await assert.rejects(submit(A, { qty: "NaN" }), /BAD_NUMBER/);
  await assert.rejects(submit(A, { ago: -1 }), /BAD_DATE/);
  await assert.rejects(submit(A, { ago: 31 }), /BAD_DATE/);
  await assert.rejects(submit(A, { product: "gold" }), /UNKNOWN_PRODUCT/);
  await assert.rejects(submit(A, { district: "atlantis" }), /UNKNOWN_DISTRICT/);
  await assert.rejects(submit(A, { market: "কল করুন ০১৭১২৩৪৫৬৭৮" }), /BAD_MARKET/);
});

test("unit price, median, district split and history add up", async () => {
  await submit(A, { product: "begun", qty: 0.5, total: 40 }); // 80 per kg
  await submit(A, { product: "begun", total: 90 });
  await submit(B, { product: "begun", total: 300 }); // the odd one out
  await submit(B, { product: "begun", district: "bogura", total: 50, ago: 2 });
  await submit(B, { product: "begun", total: 60, ago: 9 });

  const [dhaka] = await as("anon", null, "select * from public.price_overview('dhaka')");
  assert.equal(dhaka.median, 90);
  assert.equal(dhaka.reports, 3);
  assert.equal(dhaka.prev_median, 60);

  await submit(A, { product: "tomato", district: "sylhet", total: 70, ago: 20 });
  const [quiet] = await as("anon", null, "select * from public.price_overview('sylhet')");
  assert.deepEqual([quiet.median, quiet.reports, quiet.prev_median, quiet.last_price], [null, 0, null, 70]);

  const split = await as("anon", null, "select district_id, median from public.district_prices('begun')");
  assert.deepEqual(split, [{ district_id: "bogura", median: 50 }, { district_id: "dhaka", median: 90 }]);

  const days = await as("anon", null, "select median from public.price_history('begun','dhaka',30)");
  assert.deepEqual(days.map((d) => d.median), [60, 90]);
});

test("piece and kilo prices never mix", async () => {
  await submit(A, { product: "lau", total: 60 }); // no unit given: the usual one, a piece
  await submit(A, { product: "lau", total: 80, unit: "পিস" });
  await submit(B, { product: "lau", qty: 2, total: 80, unit: "কেজি" }); // 40 per kg

  const now = await as("anon", null,
    "select unit_bn, median, reports from public.price_overview() where product_id = 'lau' order by median");
  assert.deepEqual(now, [{ unit_bn: "কেজি", median: 40, reports: 1 }, { unit_bn: "পিস", median: 70, reports: 2 }]);
  for (const [unit, median] of [[null, 70], ["পিস", 70], ["কেজি", 40]]) {
    const [h] = await as("anon", null, "select median from public.price_history('lau', null, 30, $1)", [unit]);
    const [d] = await as("anon", null, "select median from public.district_prices('lau', 30, $1)", [unit]);
    assert.deepEqual([h.median, d.median], [median, median]);
  }
  const [mine] = await as("authenticated", B, "select * from public.my_reports() where product_id = 'lau'");
  assert.deepEqual([mine.unit_bn, mine.quantity], ["কেজি", 2]);

  await assert.rejects(submit(A, { product: "alu", unit: "পিস" }), /UNKNOWN_UNIT/);
  await assert.rejects(submit(B, { product: "ilish", total: 200, unit: "পিস" }), /PRICE_OUT_OF_RANGE/);
});

test("prices from before units existed keep the usual unit", async () => {
  const old = new PGlite();
  for (const f of ["local/bootstrap.sql", "migrations/20261224000001_schema.sql", "migrations/20261224000002_reference_data.sql"])
    await old.exec(sql(f));
  await old.exec(`insert into public.price_reports (product_id, district_id, quantity, total_price, bought_on)
    values ('lau','dhaka',1,60,public.bd_today()), ('alu','dhaka',1,30,public.bd_today())`);
  await old.exec(sql("migrations/20261224000003_units.sql"));
  const { rows } = await old.query("select product_id, unit_bn from public.price_reports order by id");
  assert.deepEqual(rows, [{ product_id: "lau", unit_bn: "পিস" }, { product_id: "alu", unit_bn: "কেজি" }]);
});

test("public results never carry a user id", async () => {
  const [row] = await as("anon", null, "select * from public.recent_reports()");
  assert.deepEqual(Object.keys(row).sort(),
    ["bought_on", "district_id", "id", "kind_bn", "market_name", "product_id", "unit_bn", "unit_price"]);
});

test("people see and delete only their own reports", async () => {
  const id = await submit(A, { product: "dim", total: 46, market: "  কারওয়ান   বাজার " });
  const mine = await as("authenticated", A, "select * from public.my_reports()");
  assert.equal(mine.find((r) => r.id === id).market_name, "কারওয়ান বাজার");
  assert.ok(!(await as("authenticated", B, "select * from public.my_reports()")).some((r) => r.id === id));
  const del = (u) => as("authenticated", u, "select public.delete_my_report($1) as ok", [id]).then((r) => r[0].ok);
  assert.equal(await del(B), false);
  assert.equal(await del(A), true);
});

test("one person cannot flood a product or a day", async () => {
  for (let i = 0; i < 3; i++) await submit(A, { product: "rui", total: 350 });
  await assert.rejects(submit(A, { product: "rui", total: 350 }), /PRODUCT_LIMIT/);
  await db.query(`insert into public.price_reports (product_id, unit_bn, district_id, user_id, quantity, total_price, bought_on)
    select 'alu','কেজি','dhaka',$1,1,30, public.bd_today() from generate_series(1,60)`, [B]);
  await assert.rejects(submit(B, { product: "ada", total: 180 }), /DAILY_LIMIT/);
});
