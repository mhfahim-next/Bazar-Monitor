-- Local only: made-up visits and senders, so the admin pages have something to show. Never run this on Supabase.
select setseed(0.7);
-- The sample prices were all written in one moment by two people. Spread out, they look like real use.
update public.price_reports set created_at = least(now(), (bought_on::timestamp + (7 + 14 * random()) * interval '1 hour') at time zone 'Asia/Dhaka'),
  user_id = case when bought_on < public.bd_today() - 31 then user_id end;
insert into public.page_views (at, visitor, path, source, device, browser, os, country, region, city, district_id)
select g.at, md5('visitor ' || g.who)::uuid,
       (array['/', '/', '/', '/', '/product/alu', '/product/peyaj', '/product/dim', '/list', '/add', '/my', '/about'])[1 + floor(random() * 11)::int],
       (array[null, null, 'facebook.com', 'facebook.com', 'facebook.com', 'google.com', 'google.com', 'messenger.com', 'whatsapp.com'])[1 + g.who % 9],
       case when g.who % 10 < 8 then 'mobile' when g.who % 10 = 8 then 'desktop' else 'tablet' end,
       case when g.who % 10 = 8 then (array['Chrome', 'Edge', 'Firefox'])[1 + g.who % 3] else (array['Chrome', 'Chrome', 'Facebook অ্যাপ', 'Safari', 'Samsung Internet'])[1 + g.who % 5] end,
       case when g.who % 10 = 8 then 'Windows' when g.who % 5 = 3 then 'iOS' else 'Android' end,
       case when g.who % 40 = 0 then 'SA' when g.who % 55 = 0 then 'IN' else 'BD' end,
       p.region, p.city, case when g.who % 4 > 0 then p.district end
from (select now() - (power(random(), 1.3) * 60) * interval '1 day' as at, floor(random() * 900)::int as who from generate_series(1, 6000)) g
join (values (0, 'C', 'Dhaka', 'dhaka'), (1, 'C', 'Dhaka', 'gazipur'), (2, 'B', 'Chittagong', 'chattogram'), (3, 'H', 'Netrakona', 'netrokona'),
             (4, 'G', 'Sylhet', 'sylhet'), (5, 'E', 'Rajshahi', 'rajshahi'), (6, 'D', 'Khulna', 'khulna'), (7, 'C', 'Dhaka', 'dhaka')) p (n, region, city, district)
  on p.n = g.who % 8;

insert into auth.users select ('00000000-0000-4000-8000-0000000000' || n)::uuid from generate_series(10, 59) n;
-- Ordinary people, sending from where they say they are.
insert into public.price_reports (product_id, unit_bn, district_id, user_id, quantity, total_price, bought_on, created_at)
select p.id, p.unit_bn, d.id, ('00000000-0000-4000-8000-0000000000' || (10 + g.n % 40))::uuid, 1,
       round((sqrt(p.min_price * p.max_price) * (0.9 + 0.2 * random()))::numeric), (g.at at time zone 'Asia/Dhaka')::date, g.at
from (select n, now() - (random() * 25) * interval '1 day' - interval '1 minute' as at from generate_series(1, 260) n) g
join (select *, row_number() over (order by sort) as n from public.products) p on p.n = 1 + (g.n * 7) % 60
join (values (0, 'dhaka'), (1, 'chattogram'), (2, 'sylhet'), (3, 'netrokona')) d (n, id) on d.n = g.n % 40 % 4;
-- And some to look at: from abroad, from the other end of the country, from three districts in a day, and two accounts on one phone.
insert into public.price_reports (product_id, unit_bn, district_id, user_id, market_name, quantity, total_price, bought_on, created_at)
select x.product, p.unit_bn, x.district, ('00000000-0000-4000-8000-0000000000' || x.who)::uuid, 'নতুন বাজার', 1,
       round((sqrt(p.min_price * p.max_price) * x.times)::numeric), public.bd_today(), now() - x.ago * interval '1 minute'
from (values ('alu', 'sylhet', 50, 1, 14), ('peyaj', 'rajshahi', 51, 2.6, 31), ('begun', 'dhaka', 52, 1, 52), ('begun', 'khulna', 52, 1, 55),
             ('begun', 'sylhet', 52, 1, 57), ('dim', 'khulna', 53, 1, 75), ('dim', 'khulna', 54, 1, 79), ('ada', 'barishal', 55, 1, 96)) x (product, district, who, times, ago)
join public.products p on p.id = x.product;
insert into public.report_origins (report_id, at, visitor, network, device, browser, os, country, region, city)
select pr.id, pr.created_at, md5('sender ' || case when pr.user_id::text ~ '5[34]$' then 'same' else pr.user_id::text end)::uuid, left(md5(pr.user_id::text), 16),
       'mobile', 'Chrome', 'Android', case when pr.user_id::text ~ '50$' then 'SA' else 'BD' end,
       case when pr.user_id::text ~ '51$' then 'B' when pr.user_id::text ~ '5[2-5]$' then 'C'
            else (array['C', 'B', 'G', 'H'])[1 + case pr.district_id when 'chattogram' then 1 when 'sylhet' then 2 when 'netrokona' then 3 else 0 end] end,
       case when pr.user_id::text ~ '50$' then 'Riyadh' when pr.user_id::text ~ '51$' then 'Chittagong' when pr.user_id::text ~ '5[2-5]$' then 'Dhaka'
            else (array['Dhaka', 'Chittagong', 'Sylhet', 'Netrakona'])[1 + case pr.district_id when 'chattogram' then 1 when 'sylhet' then 2 when 'netrokona' then 3 else 0 end] end
from public.price_reports pr where pr.user_id::text ~ '-0000000000[1-5][0-9]$';
analyze public.page_views;
