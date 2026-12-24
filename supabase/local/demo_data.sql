-- Local only: made-up prices so the pages have something to show. Never run this on Supabase.
select setseed(0.42);
insert into public.price_reports (product_id, unit_bn, district_id, quantity, total_price, bought_on)
select p.id, p.unit_bn, d.id, 1,
       greatest(1, round((sqrt(p.min_price * p.max_price)
         * (1 + 0.16 * sin(g.day / 17.0 + p.n)) * (0.92 + 0.16 * ((d.sort * 37 % 64) / 64.0))
         * (0.94 + 0.12 * random()))::numeric)),
       public.bd_today() - g.day
from (select (random() * 119)::int as day,
             1 + floor(random() * (select count(*) from public.products))::int as pn,
             1 + floor(64 * power(random(), 2.2))::int as dn
      from generate_series(1, 60000)) g
join (select *, row_number() over (order by category_id, sort)::int as n from public.products) p on p.n = g.pn
join (select *, row_number() over (order by id not in ('dhaka','chattogram','khulna','rajshahi','sylhet','bogura'), (sort * 13) % 64)::int as n from public.districts) d on d.n = g.dn;
-- Fewer prices in the second unit of the things sold both ways.
insert into public.price_reports (product_id, unit_bn, district_id, quantity, total_price, bought_on)
select u.product_id, u.unit_bn, d.id, 1,
       greatest(1, round((sqrt(u.min_price * u.max_price) * (0.88 + 0.24 * random()))::numeric)),
       public.bd_today() - (g.day * 119)::int
from (select random() as day, 1 + floor(random() * (select count(*) from public.product_units))::int as un, 1 + floor(64 * power(random(), 2.2))::int as dn
      from generate_series(1, 6000)) g
join (select *, row_number() over (order by product_id)::int as n from public.product_units) u on u.n = g.un
join (select *, row_number() over (order by id not in ('dhaka','chattogram','khulna','rajshahi','sylhet','bogura'), (sort * 13) % 64)::int as n from public.districts) d on d.n = g.dn;
-- Person 1 is the admin; 2 and 3 are buyers, since a market name is suggested only after two people use it.
insert into auth.users select ('00000000-0000-4000-8000-00000000000' || n)::uuid from generate_series(1, 3) n;
-- Markets for a third of the prices, one odd price, one flagged price, a request and an official price.
update public.price_reports pr set market_name =
  (array['কারওয়ান বাজার', 'নতুন বাজার', 'কারওয়ানবাজার', 'রেলগেট বাজার', 'স্টেশন বাজার'])[1 + pr.id % 5],
  user_id = ('00000000-0000-4000-8000-00000000000' || 2 + pr.id / 3 % 2)::uuid
where pr.id % 3 = 0;
-- The local admin, used only by "npm run dev" without Supabase.
insert into public.admins values ('00000000-0000-4000-8000-000000000001');
insert into public.price_reports (product_id, unit_bn, district_id, quantity, total_price, bought_on)
values ('alu', 'কেজি', 'dhaka', 1, 150, public.bd_today());
insert into public.report_flags (report_id, user_id)
select max(pr.id), u.id from public.price_reports pr
cross join (select id from auth.users where id::text ~ '[23]$') u group by u.id;
insert into public.product_requests (user_id, name)
select id, 'কচুর ফুল' from auth.users where id::text ~ '[23]$';
insert into public.official_prices values ('peyaj', 'কেজি', public.bd_today() - 1, 70, 85);
analyze public.price_reports;
