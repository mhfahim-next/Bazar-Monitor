// The daily collection, with a stand-in for the department's site: extensions.http reads its answers from a table.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { GOV_DISTRICTS, readGovDay } from "../lib/gov-prices.ts";
import { freshDb, runAs } from "./helpers.mjs";

let db, as;
const one = async (q, p) => (await db.query(q, p)).rows[0];
const sync = async () => (await one("select public.gov_sync() as n")).n;

before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.exec(`
    create schema extensions;
    create type extensions.http_method as enum ('GET', 'POST');
    create type extensions.http_header as (field varchar, value varchar);
    create type extensions.http_request as (method extensions.http_method, uri varchar, headers extensions.http_header[], content_type varchar, content varchar);
    create type extensions.http_response as (status int, content_type varchar, headers extensions.http_header[], content varchar);
    create function extensions.http_header(varchar, varchar) returns extensions.http_header language sql as $$ select $1, $2 $$;
    create function extensions.http_set_curlopt(varchar, varchar) returns boolean language sql as $$ select true $$;
    create table asked (district jsonb, day date);
    create table site (down boolean, low text, answer text); insert into site values (false, '165', null);
    create function extensions.http(r extensions.http_request) returns extensions.http_response language plpgsql as $$
    declare b jsonb := r.content::jsonb; s public.site;
    begin
      select * into s from public.site;
      if s.down then raise exception 'Operation timed out'; end if;
      insert into public.asked values (b -> 'district_id', (b ->> 'price_date')::date);
      return (200, 'application/json', null, coalesce(s.answer, case when b -> 'district_id' = '[33]'
        then '{"success":false,"message":"data Not found!"}'
        else format('{"success":true,"data":[{"commodity_id":897,"unit_retail":2,"r_lowestPrice":"%s","r_highestPrice":"175"},{"commodity_id":896,"unit_retail":2,"r_lowestPrice":null,"r_highestPrice":null}]}', s.low) end))::extensions.http_response;
    end $$;`);
});

test("the database and the site agree on the department's district numbers", async () => {
  const { rows } = await db.query("select id, gov_id from public.districts");
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.id, r.gov_id])), GOV_DISTRICTS);
});

test("a site that is down is noted, and tried again next time", async () => {
  await db.query("update site set down = true");
  assert.equal(await sync(), 0);
  const [s] = await as("anon", null, "select * from public.gov_status()");
  assert.match(s.error, /timed out/);
  assert.equal(s.days, 0);
  await db.query("update site set down = false");
});

test("an answer that makes no sense is not saved as an empty day", async () => {
  await db.query("update site set answer = '{\"message\":\"Server Error\"}'");
  assert.equal(await sync(), 0);
  assert.equal((await one("select count(*)::int as n from public.gov_days")).n, 0);
  await db.query("update site set answer = null");
});

test("a year is collected, newest days first, without Fridays and Saturdays", async () => {
  assert.equal(await sync(), 1000);
  const first = (await db.query("select min(day) as a, max(day) as b from asked")).rows[0];
  assert.ok(first.b > first.a);
  while (await sync());
  const { n, off } = await one("select count(*)::int as n, count(*) filter (where extract(dow from day) in (5, 6))::int as off from asked");
  const workdays = (await one("select count(*)::int as n from generate_series(0, 365) x where extract(dow from public.bd_today() - x) not in (5, 6)")).n;
  assert.equal(n, workdays * 65);
  assert.equal(off, 0);
  const [s] = await as("anon", null, "select * from public.gov_status()");
  assert.deepEqual([s.waiting, s.error, s.days], [0, null, workdays]);
});

test("visitors can read the newest prices and the history", async () => {
  const latest = await as("anon", null, "select * from public.gov_latest('netrokona')");
  assert.equal(latest.length, 2);
  assert.ok(latest[0].on_date > latest[1].on_date);
  assert.deepEqual(readGovDay(latest[0]).map((p) => [p.good, p.low, p.high]), [[897, 165, 175]]);
  const before = await as("anon", null, "select * from public.gov_before('netrokona')");
  const gap = (a, b) => (Date.parse(a.on_date) - Date.parse(b.on_date)) / 86400000;
  assert.equal(before.length, 2);
  assert.ok(gap(latest[0], before[0]) >= 7 && gap(latest[0], before[0]) <= 9);
  assert.equal((await as("anon", null, "select * from public.gov_before('barishal')")).length, 0);
  const month = await as("anon", null, "select * from public.gov_history('all', 897, 30)");
  assert.ok(month.length >= 20 && month.length <= 22);
  assert.ok(month[0].on_date < month[1].on_date);
  assert.equal((await as("anon", null, "select * from public.gov_history('barishal', 897, 30)")).length, 0);
});

test("recent days are asked for again, and an empty answer never wipes a price", async () => {
  await db.exec("truncate asked; update public.gov_days set checked_at = now() - interval '1 day'; update site set low = '170'");
  const n = await sync();
  assert.ok(n >= 5 * 65 && n <= 6 * 65, String(n)); // the last week only
  assert.equal(readGovDay((await as("anon", null, "select * from public.gov_latest('dhaka')"))[0])[0].low, 170);
  await db.exec("update public.gov_days set checked_at = now() - interval '1 day'");
  await db.query("update site set answer = '{\"success\":false,\"message\":\"data Not found!\"}'");
  await sync();
  assert.equal(readGovDay((await as("anon", null, "select * from public.gov_latest('dhaka')"))[0])[0].low, 170);
});

test("only the database itself can collect or change official prices", async () => {
  for (const q of ["select public.gov_sync()", "select public.gov_save('all', '2026-01-01', '{}')", "select * from public.gov_days",
    "select * from public.gov_sync_state", "insert into public.gov_days values ('all', '2026-01-01', '[]')"])
    for (const role of ["anon", "authenticated"]) await assert.rejects(as(role, null, q), /permission denied/, q);
});
