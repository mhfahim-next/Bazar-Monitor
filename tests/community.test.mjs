// Flags, product requests, the admin page, markets and official prices.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, runAs } from "./helpers.mjs";

const [ADMIN, A, B, C, D, E] = "0abcde".split("").map((x) => `00000000-0000-4000-8000-00000000000${x}`);
let db, as;

before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.query("insert into auth.users select unnest($1::uuid[])", [[ADMIN, A, B, C, D, E]]);
  await db.query("insert into public.admins values ($1)", [ADMIN]);
});

const call = (user, fn, ...args) =>
  as("authenticated", user, `select * from public.${fn}(${args.map((_, i) => `$${i + 1}`).join(",")})`, args);
const submit = async (user, product, total, { district = "dhaka", market = null, ago = 0 } = {}) =>
  (await as("authenticated", user,
    "select public.submit_price($1,$2,1,$3, public.bd_today() - $4::int, $5) as id", [product, district, total, ago, market]))[0].id;
const visible = async (id) => (await as("anon", null, "select * from public.recent_reports(null, null, 50)")).some((r) => r.id === id);

test("three different people hide a price, one person cannot", async () => {
  const id = await submit(A, "alu", 100);
  await assert.rejects(call(A, "flag_report", id), /OWN_REPORT/);
  for (let i = 0; i < 4; i++) await call(B, "flag_report", id);
  await call(C, "flag_report", id);
  assert.equal(await visible(id), true);
  await call(D, "flag_report", id);
  assert.equal(await visible(id), false);

  // The admin brings it back, and more flags no longer matter.
  const [row] = await call(ADMIN, "admin_reports", "flagged");
  assert.deepEqual([row.id, row.flags, row.hidden], [id, 3, true]);
  await call(ADMIN, "admin_review", id, false);
  await call(E, "flag_report", id);
  assert.equal(await visible(id), true);
  assert.equal((await call(ADMIN, "admin_reports", "flagged")).length, 0);
});

test("flagging needs a session and has a daily limit", async () => {
  await assert.rejects(as("anon", null, "select public.flag_report(1)"), /permission denied/);
  await assert.rejects(call(null, "flag_report", 1), /NOT_SIGNED_IN/);
  const { rows } = await db.query(`insert into public.price_reports (product_id, unit_bn, district_id, quantity, total_price, bought_on)
    select 'chini','কেজি','dhaka',1,120, public.bd_today() from generate_series(1,21) returning id`);
  for (const r of rows.slice(0, 20)) await call(E, "flag_report", r.id).catch((e) => assert.match(e.message, /FLAG_LIMIT/));
  await assert.rejects(call(E, "flag_report", rows[20].id), /FLAG_LIMIT/);
});

test("only admins reach the admin functions", async () => {
  for (const [fn, ...args] of [
    ["admin_reports", "all"], ["admin_review", 1, true], ["admin_requests"], ["admin_close_request", "x"], ["admin_products"],
    ["admin_add_product", "x-y", "নাম", "name", "sobji", "কেজি", 10, "alu"], ["admin_set_typical", "alu", "কেজি", 10],
    ["admin_set_active", "alu", false], ["admin_save_official", "alu", "কেজি", "2026-01-01", 1, 2],
    ["admin_delete_official", "alu", "কেজি", "2026-01-01"],
  ]) {
    await assert.rejects(call(A, fn, ...args), /NOT_ADMIN/, fn);
    await assert.rejects(as("anon", null, `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(",")})`, args), /permission denied/, fn);
  }
  for (const table of ["admins", "report_flags", "product_requests", "official_prices"]) {
    await assert.rejects(as("authenticated", ADMIN, `select * from public.${table}`), /permission denied/);
    await assert.rejects(as("authenticated", A, `delete from public.${table}`), /permission denied/);
  }
  assert.deepEqual([(await call(A, "is_admin"))[0].is_admin, (await call(ADMIN, "is_admin"))[0].is_admin], [false, true]);
});

test("odd prices are listed next to the usual one", async () => {
  for (const u of [A, B, C]) await submit(u, "begun", 80);
  const id = await submit(D, "begun", 300);
  const odd = await call(ADMIN, "admin_reports", "odd");
  assert.deepEqual(odd.map((r) => [r.id, r.usual]), [[id, 80]]);
  await call(ADMIN, "admin_review", id, true);
  assert.equal(await visible(id), false);
});

test("requests for the same product are counted together", async () => {
  await call(A, "request_product", " কচুর   ফুল ");
  await call(B, "request_product", "কচুরফুল");
  const [q] = await call(ADMIN, "admin_requests");
  assert.equal(q.people, 2);
  await assert.rejects(call(A, "request_product", "ফোন ০১৭১২৩৪৫৬৭৮"), /BAD_NAME/);
  await assert.rejects(call(A, "request_product", "ক"), /BAD_NAME/);
  for (let i = 0; i < 4; i++) await call(A, "request_product", `নতুন পণ্য ${i}`);
  await assert.rejects(call(A, "request_product", "আরেকটা"), /REQUEST_LIMIT/);
  await call(ADMIN, "admin_close_request", q.key);
  assert.ok(!(await call(ADMIN, "admin_requests")).some((r) => r.key === q.key));
});

test("an added product can be priced at once, and hidden again", async () => {
  const add = (id, name = "কচুর ফুল", picture = "kochur-loti") =>
    call(ADMIN, "admin_add_product", id, name, "Taro flower", "sobji", "আঁটি", 20, picture, "কেজি", 60);
  await assert.rejects(add("Bad Id"), /BAD_PRODUCT/);
  await assert.rejects(add("kochur-ful", "কচুর ফুল", "no-such-picture"), /BAD_PRODUCT/);
  await add("kochur-ful");
  await assert.rejects(add("kochur-ful-2"), /PRODUCT_EXISTS/);
  const list = async () => (await as("anon", null, "select * from public.list_products()")).find((p) => p.id === "kochur-ful");
  const p = await list();
  assert.deepEqual([p.picture, p.unit_bn, p.other_units], ["kochur-loti", "আঁটি", ["কেজি"]]);
  await submit(A, "kochur-ful", 25);
  await assert.rejects(submit(A, "kochur-ful", 150), /PRICE_OUT_OF_RANGE/);
  await call(ADMIN, "admin_set_typical", "kochur-ful", "আঁটি", 100);
  await submit(A, "kochur-ful", 150);
  await call(ADMIN, "admin_set_active", "kochur-ful", false);
  assert.equal(await list(), undefined);
  assert.equal((await call(ADMIN, "admin_products")).filter((x) => x.id === "kochur-ful").length, 2);
});

test("one market written two ways is one market", async () => {
  await submit(A, "peyaj", 80, { market: "কারওয়ান বাজার" });
  await submit(B, "peyaj", 90, { market: "কারওয়ানবাজার" });
  await submit(C, "peyaj", 60, { market: "রেলগেট" });
  await submit(D, "peyaj", 70);
  const rows = await as("anon", null, "select median, reports from public.market_prices('peyaj','dhaka')");
  assert.deepEqual(rows, [{ median: 60, reports: 1 }, { median: 85, reports: 2 }]);
  // A name only one person has used is not suggested to others.
  assert.equal((await as("anon", null, "select * from public.list_markets('dhaka')")).length, 1);
});

test("the newest official price is shown, and a mistake can be fixed", async () => {
  const { today, before } = (await db.query("select public.bd_today()::text as today, (public.bd_today() - 20)::text as before")).rows[0];
  const save = (day, low, high, unit = "কেজি") => call(ADMIN, "admin_save_official", "peyaj", unit, day, low, high);
  await save(before, 60, 70);
  await save(today, 75, 85);
  await save(today, 70, 85);
  await assert.rejects(save(today, 90, 80), /BAD_NUMBER/);
  await assert.rejects(save(today, 70, 80, "পিস"), /UNKNOWN_UNIT/);
  const latest = () => as("anon", null, "select low, high, on_date from public.official_latest('peyaj')");
  assert.deepEqual(await latest(), [{ low: 70, high: 85, on_date: today }]);
  await call(ADMIN, "admin_delete_official", "peyaj", "কেজি", today);
  assert.equal((await latest())[0].on_date, before);
});

test("the overview says how many prices the comparison rests on", async () => {
  await submit(A, "ada", 200);
  await submit(A, "ada", 180, { ago: 8 });
  const [r] = await as("anon", null, "select reports, prev_reports from public.price_overview() where product_id = 'ada'");
  assert.deepEqual(r, { reports: 1, prev_reports: 1 });
});
