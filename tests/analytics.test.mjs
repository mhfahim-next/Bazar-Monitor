// Visits, where prices are sent from, and the signs of made-up ones.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, runAs, sql } from "./helpers.mjs";
import { isBot, pagePath, readOrigin, sourceOf } from "../lib/visit-info.ts";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [ADMIN, ...P] = Array.from({ length: 16 }, (_, n) => id(n));
let db, as;

before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.query("insert into auth.users select unnest($1::uuid[])", [[ADMIN, ...P]]);
  await db.query("insert into public.admins values ($1)", [ADMIN]);
});

const call = (user, fn, ...args) =>
  as(user ? "authenticated" : "anon", user, `select * from public.${fn}(${args.map((_, i) => `$${i + 1}`).join(",")})`, args);
const visit = (visitor, path = "/", { source = null, region = "C", city = "Dhaka", district = null } = {}) =>
  call(null, "record_visit", visitor, path, source, "mobile", "Chrome", "Android", "BD", region, city, district);

/** Sends a price and says where from. Gives its number back. */
async function send(user, { product = "alu", district = "dhaka", total = 30, visitor = user, ip = user, country = "BD", region = "C", city = "Dhaka", origin = true } = {}) {
  const [{ submit_price: report }] = await call(user, "submit_price", product, district, 1, total);
  if (origin) await call(user, "record_origin", report, visitor, ip, "mobile", "Chrome", "Android", country, region, city);
  return report;
}
const signsOf = async (report) => (await call(ADMIN, "admin_origins", "all", 200)).find((r) => r.id === report).signs;

test("visits are counted by person, page, source and place", async () => {
  await visit(id(901), "/", { source: "facebook.com", district: "sylhet" });
  await visit(id(901), "/list");
  await visit(id(902), "/", { region: "G", city: "Sylhet", district: "not-a-district" });
  const [{ data }] = await call(ADMIN, "admin_traffic", 7);
  assert.deepEqual([data.visitors, data.views, data.newcomers, data.now, data.days.length, data.hours.length], [2, 3, 2, 2, 7, 24]);
  assert.deepEqual([data.days.at(-1).visitors, data.days.at(-1).views], [2, 3]);
  assert.deepEqual(data.top.paths[0], { name: "/", visitors: 2, views: 2 });
  assert.deepEqual(data.top.divisions.map((d) => d.name).sort(), ["ঢাকা", "সিলেট"]);
  assert.ok(data.top.sources.some((s) => s.name === "facebook.com"));
  assert.ok(data.top.chosen.some((s) => s.name === "sylhet"));
});

test("an earlier visit makes someone a returning visitor", async () => {
  await db.query("update public.page_views set at = now() - interval '9 days' where id = (select min(id) from public.page_views)");
  const [{ data }] = await call(ADMIN, "admin_traffic", 7);
  assert.deepEqual([data.visitors, data.newcomers, data.before.visitors], [2, 1, 1]);
});

test("one visitor can only add so many visits", async () => {
  await db.query("insert into public.page_views (visitor, path, device, browser, os) select $1, '/', 'mobile', 'Chrome', 'Android' from generate_series(1, 300)", [id(903)]);
  assert.equal((await visit(id(903)))[0].record_visit, false);
  await db.query("delete from public.page_views where visitor = $1", [id(903)]);
});

test("an honest price has no signs", async () => assert.deepEqual(await signsOf(await send(P[0])), []));

test("the place it was sent from is compared with the district", async () => {
  assert.deepEqual(await signsOf(await send(P[1], { district: "sylhet", region: "E", city: "Rajshahi" })), ["far"]);
  assert.deepEqual(await signsOf(await send(P[1], { district: "sylhet" })), ["far_dhaka"]);
  assert.deepEqual(await signsOf(await send(P[2], { country: "IN", region: "WB", city: "Kolkata" })), ["abroad"]);
  assert.deepEqual(await signsOf(await send(P[2], { country: null, region: null, city: null })), []);
});

test("three districts in one day, and a price sent around the site", async () => {
  const [a] = [await send(P[3], { region: "C" }), await send(P[3], { district: "khulna", region: "D" }), await send(P[3], { district: "sylhet", region: "G" })];
  assert.deepEqual(await signsOf(a), ["districts"]);
  assert.deepEqual(await signsOf(await send(P[4], { origin: false })), ["no_origin"]);
});

test("several accounts on one device, or many on one connection", async () => {
  const a = await send(P[5], { product: "peyaj", total: 60, visitor: id(700) });
  assert.deepEqual(await signsOf(a), []);
  await send(P[6], { product: "peyaj", total: 60, visitor: id(700) });
  assert.deepEqual(await signsOf(a), ["accounts"]);
  const three = [];
  for (const u of [P[7], P[8], P[9]]) three.push(await send(u, { product: "ada", total: 200, ip: "103.1.1.1" }));
  assert.deepEqual(await signsOf(three[0]), []);
  await send(P[10], { product: "ada", total: 200, ip: "103.1.1.1" });
  assert.deepEqual(await signsOf(three[0]), ["accounts"]);
});

test("many prices at once, an odd price, a flag and an earlier removal", async () => {
  const goods = (await db.query("select id, sqrt(min_price * max_price) as t from public.products where id not in ('alu', 'peyaj', 'ada') order by sort limit 15")).rows;
  let last;
  for (const g of goods) last = await send(P[11], { product: g.id, total: Math.round(g.t) });
  assert.ok((await signsOf(last)).includes("burst"));
  const odd = await send(P[12], { total: 90 });
  assert.deepEqual(await signsOf(odd), ["price"]);
  await call(P[0], "flag_report", odd);
  await call(ADMIN, "admin_review", odd, true);
  assert.ok((await signsOf(odd)).includes("flags"));
  assert.ok(!(await signsOf(odd)).includes("history"));
  assert.deepEqual(await signsOf(await send(P[12])), ["history"]);
});

test("suspects are the unreviewed ones with two points or more, worst first", async () => {
  const rows = await call(ADMIN, "admin_origins", "suspect", 200);
  assert.ok(rows.length && rows.every((r) => r.score >= 2));
  assert.deepEqual(rows.map((r) => r.score), rows.map((r) => r.score).sort((a, b) => b - a));
  const [{ data }] = await call(ADMIN, "admin_overview");
  assert.equal(data.suspect, rows.length);
  assert.ok(data.today.reports > 20 && data.today.senders > 5);
});

test("removing a sender hides all of that person's prices and nobody else's", async () => {
  const mine = (await db.query("select id from public.price_reports where user_id = $1", [P[3]])).rows.map((r) => r.id);
  const others = (await db.query("select count(*)::int as n from public.price_reports where not hidden and user_id <> $1", [P[3]])).rows[0].n;
  assert.equal((await call(ADMIN, "admin_remove_sender", mine[0]))[0].admin_remove_sender, mine.length);
  assert.equal((await db.query("select count(*)::int as n from public.price_reports where not hidden")).rows[0].n, others);
});

test("an origin is written once, only by the sender, and never holds the address", async () => {
  const report = await send(P[13], { ip: "203.0.113.7", origin: false });
  await call(P[14], "record_origin", report, null, "1.1.1.1", "mobile", "Chrome", "Android", "BD", "C", "Dhaka");
  assert.equal((await db.query("select * from public.report_origins where report_id = $1", [report])).rows.length, 0);
  await call(P[13], "record_origin", report, null, "203.0.113.7", "mobile", "Chrome", "Android", "BD", "C", "Dhaka");
  await call(P[13], "record_origin", report, null, "203.0.113.7", "desktop", "Safari", "macOS", "BD", "G", "Sylhet");
  const [row] = (await db.query("select * from public.report_origins where report_id = $1", [report])).rows;
  assert.equal(row.city, "Dhaka");
  assert.match(row.network, /^[0-9a-f]{16}$/);
});

test("only the admin can read any of it", async () => {
  for (const q of [["admin_traffic", 7], ["admin_overview"], ["admin_origins"], ["admin_remove_sender", 1]]) {
    await assert.rejects(call(P[0], ...q), /NOT_ADMIN/);
    await assert.rejects(call(null, ...q), /permission denied/);
  }
  await assert.rejects(call(ADMIN, "report_signs", 30), /permission denied/);
  for (const t of ["page_views", "report_origins", "origin_salt"])
    await assert.rejects(as("authenticated", ADMIN, `select * from public.${t}`), /permission denied/);
});

test("the local sample visits load", async () => {
  const demo = await freshDb();
  await demo.exec(sql("local/demo_data.sql"));
  await demo.exec(sql("local/demo_visits.sql"));
  const ask = runAs(demo);
  const [{ data }] = await ask("authenticated", id(1), "select * from public.admin_traffic(30)");
  assert.ok(data.visitors > 100 && data.reports > 0);
  const rows = await ask("authenticated", id(1), "select * from public.admin_origins('suspect')");
  assert.ok(new Set(rows.flatMap((r) => r.signs)).size >= 4);
});

test("headers become a rough description", () => {
  const read = (ua, extra = {}) => readOrigin(new Headers({ "user-agent": ua, ...extra }));
  const phone = "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36";
  assert.deepEqual(read(phone, { "x-vercel-ip-country": "BD", "x-vercel-ip-country-region": "B", "x-vercel-ip-city": "Cox%27s%20Bazar" }),
    { device: "mobile", browser: "Chrome", os: "Android", country: "BD", region: "B", city: "Cox's Bazar" });
  const iphone = read("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1");
  assert.deepEqual([iphone.device, iphone.browser, iphone.os, iphone.city], ["mobile", "Safari", "iOS", null]);
  assert.equal(read("Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 Chrome/140.0 Safari/537.36").device, "tablet");
  assert.equal(read("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0").browser, "Edge");
  assert.ok(isBot("Googlebot/2.1") && isBot("") && !isBot(phone));
});

test("sources and pages are cleaned", () => {
  assert.equal(sourceOf("https://l.facebook.com/l.php?u=secret", "x.app"), "facebook.com");
  assert.equal(sourceOf("https://www.google.com.bd/", "x.app"), "google.com");
  assert.equal(sourceOf("https://x.app/list", "x.app"), null);
  assert.equal(sourceOf("javascript:alert(1)", "x.app"), null);
  assert.equal(pagePath("/product/alu"), "/product/alu");
  for (const p of ["/admin", "/product/<b>", "/x", null]) assert.equal(pagePath(p), null);
});
