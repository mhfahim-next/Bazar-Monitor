-- Official retail prices of the Department of Agricultural Marketing, collected by the database itself.
-- Every five minutes it asks for whatever is missing or may have changed, one request at a time, for 40 seconds at most.
-- New prices are saved the same day. In between it works backwards until it has a year of history.
-- To stop: select cron.unschedule('gov-prices');

-- The department's own number for each district.
alter table public.districts add column gov_id smallint unique;
update public.districts d set gov_id = v.gov_id
from (values
('dhaka',47), ('gazipur',41), ('narayanganj',43), ('narsingdi',40), ('manikganj',46), ('munshiganj',48),
('tangail',44), ('kishoreganj',45), ('faridpur',52), ('gopalganj',51), ('madaripur',50), ('rajbari',49),
('shariatpur',42), ('chattogram',8), ('coxs-bazar',9), ('cumilla',1), ('brahmanbaria',3), ('chandpur',6),
('feni',2), ('noakhali',5), ('lakshmipur',7), ('rangamati',4), ('khagrachhari',10), ('bandarban',11),
('rajshahi',15), ('chapainawabganj',18), ('naogaon',19), ('natore',16), ('pabna',13), ('sirajganj',12),
('bogura',14), ('joypurhat',17), ('khulna',27), ('bagerhat',28), ('satkhira',21), ('jashore',20),
('jhenaidah',29), ('magura',26), ('narail',23), ('kushtia',25), ('chuadanga',24), ('meherpur',22),
('barishal',33), ('bhola',34), ('patuakhali',31), ('pirojpur',32), ('jhalokathi',30), ('barguna',35),
('sylhet',36), ('moulvibazar',37), ('habiganj',38), ('sunamganj',39), ('rangpur',59), ('dinajpur',54),
('thakurgaon',58), ('panchagarh',53), ('nilphamari',56), ('lalmonirhat',55), ('kurigram',60), ('gaibandha',57),
('mymensingh',62), ('jamalpur',63), ('sherpur',61), ('netrokona',64)
) as v (id, gov_id) where d.id = v.id;

-- One row per place and day. "all" is the national average, which the department works out itself.
-- goods: [[the department's number for the good, its number for the unit, lowest, highest], ...], exactly as published.
-- Which good is which product is decided in lib/gov-prices.ts, so a correction there also covers old days.
create table public.gov_days (
  place text not null,
  on_date date not null,
  goods jsonb not null,
  checked_at timestamptz not null default now(),
  primary key (place, on_date)
);

-- How the last round went. A single row.
create table public.gov_sync_state (
  only_row boolean primary key default true check (only_row),
  ran_at timestamptz not null,
  error text
);

-- What to ask for next, newest first. Nothing is published on Fridays and Saturdays.
-- Districts send prices in late, so the last week is asked for again: two days every six hours, the rest once a day.
create function public.gov_due() returns table (place text, on_date date, gov_id smallint, is_new boolean)
language sql stable set search_path = ''
as $$
  select p.place, d.day, p.gov_id, g.place is null
  from (select 'all' as place, null::smallint as gov_id union all select x.id, x.gov_id from public.districts x where x.gov_id is not null) p
  cross join (select public.bd_today() - n as day, n from generate_series(0, 365) n) d
  left join public.gov_days g on g.place = p.place and g.on_date = d.day
  where extract(dow from d.day) not in (5, 6)
    and (g.place is null
      or (d.n <= 1 and g.checked_at < now() - interval '6 hours')
      or (d.n between 2 and 7 and g.checked_at < now() - interval '20 hours'))
  order by d.day desc, p.gov_id nulls first
$$;

-- Saves one answer. A day that had prices is never emptied by a later empty answer.
create function public.gov_save(p_place text, p_day date, p_answer jsonb) returns void
language plpgsql volatile set search_path = ''
as $$
declare
  v_goods jsonb;
begin
  if jsonb_typeof(p_answer -> 'data') = 'array' then
    select coalesce(jsonb_agg(jsonb_build_array(
             (r ->> 'commodity_id')::int, (r ->> 'unit_retail')::int,
             (r ->> 'r_lowestPrice')::numeric, (r ->> 'r_highestPrice')::numeric)), '[]')
    into v_goods
    from jsonb_array_elements(p_answer -> 'data') r
    where coalesce(r ->> 'r_lowestPrice', '0')::numeric > 0;
  elsif p_answer ->> 'message' ilike '%not found%' then
    v_goods := '[]'; -- their way of saying nothing was published
  else
    raise exception 'unexpected answer: %', left(p_answer::text, 200);
  end if;
  insert into public.gov_days as g (place, on_date, goods) values (p_place, p_day, v_goods)
  on conflict (place, on_date) do update
    set checked_at = now(), goods = case when excluded.goods = '[]' then g.goods else excluded.goods end;
end $$;

-- Returns how many days were asked for. After three failures in a row it gives up until the next round.
create function public.gov_sync(p_seconds int default 40) returns int
language plpgsql volatile set search_path = extensions
as $$
declare
  v_until timestamptz := clock_timestamp() + make_interval(secs => p_seconds);
  v_due record;
  v_answer record;
  v_done int := 0;
  v_failed int := 0;
  v_error text;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('gov_sync', 0)) then return 0; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '10');
  for v_due in select * from public.gov_due() limit 1000 loop
    exit when clock_timestamp() > v_until or v_failed >= 3;
    begin
      select r.status, r.content into v_answer from extensions.http((
        'POST',
        'https://moa-services.com/agri-service/crop-price-info/reports/price-report/market-daily-price-report',
        array[extensions.http_header('Accept', 'application/json')],
        'application/json',
        jsonb_build_object(
          'district_id', case when v_due.gov_id is null then '[]' else jsonb_build_array(v_due.gov_id) end,
          'price_type_id', jsonb_build_array('Retail'), 'select_type', 'Daily', 'price_date', v_due.on_date)::text
      )::extensions.http_request) r;
      if v_answer.status <> 200 then raise exception 'status %', v_answer.status; end if;
      perform public.gov_save(v_due.place, v_due.on_date, v_answer.content::jsonb);
      v_done := v_done + 1;
      v_failed := 0;
    exception when others then
      v_failed := v_failed + 1;
      v_error := format('%s %s: %s', v_due.place, v_due.on_date, sqlerrm);
    end;
  end loop;
  insert into public.gov_sync_state as s (ran_at, error) values (now(), v_error)
  on conflict (only_row) do update set ran_at = excluded.ran_at, error = excluded.error;
  return v_done;
end $$;

-- ---------- reading ----------
-- The two newest days with prices, because a day can be half filled in.
create function public.gov_latest(p_place text default 'all') returns table (on_date text, goods jsonb)
language sql stable security definer set search_path = ''
as $$
  select to_char(g.on_date, 'YYYY-MM-DD'), g.goods from public.gov_days g
  where g.place = p_place and g.goods <> '[]' and g.on_date > public.bd_today() - 8
  order by g.on_date desc limit 2
$$;

create function public.gov_history(p_place text, p_good int, p_days int default 30)
returns table (on_date text, goods jsonb)
language sql stable security definer set search_path = ''
as $$
  select to_char(g.on_date, 'YYYY-MM-DD'), jsonb_build_array(x)
  from public.gov_days g cross join jsonb_array_elements(g.goods) x
  where g.place = p_place and (x ->> 0)::int = p_good
    and g.on_date > public.bd_today() - least(greatest(p_days, 1), 366)
  order by g.on_date
$$;

-- For the admin page: is it still working, and how much is there?
create function public.gov_status()
returns table (ran_at timestamptz, error text, first_day text, last_day text, days int, waiting int)
language sql stable security definer set search_path = ''
as $$
  select s.ran_at, s.error, d.first_day, d.last_day, d.days,
         (select count(*) from public.gov_due() q where q.is_new)::int
  from (select to_char(min(g.on_date), 'YYYY-MM-DD') as first_day, to_char(max(g.on_date), 'YYYY-MM-DD') as last_day,
               count(distinct g.on_date)::int as days
        from public.gov_days g where g.goods <> '[]') d
  left join public.gov_sync_state s on true
$$;

-- ---------- access ----------
alter table public.gov_days enable row level security;
alter table public.gov_sync_state enable row level security;
revoke all on public.gov_days, public.gov_sync_state from anon, authenticated;
revoke execute on function
  public.gov_due(), public.gov_save(text, date, jsonb), public.gov_sync(int),
  public.gov_latest(text), public.gov_history(text, int, int), public.gov_status()
  from public, anon, authenticated;
grant execute on function public.gov_latest(text), public.gov_history(text, int, int), public.gov_status()
  to anon, authenticated;

-- ---------- the schedule ----------
-- Skipped in the local database, which has neither extension.
do $$
begin
  if (select count(*) from pg_available_extensions where name in ('http', 'pg_cron')) < 2 then return; end if;
  create extension if not exists http with schema extensions;
  create extension if not exists pg_cron with schema pg_catalog;
  perform cron.schedule('gov-prices', '*/5 * * * *', 'select public.gov_sync()');
  -- The record of every run would otherwise grow for ever.
  perform cron.schedule('gov-prices-tidy', '17 20 * * *',
    $job$delete from cron.job_run_details where end_time < now() - interval '3 days'
         and jobid in (select jobid from cron.job where jobname like 'gov-prices%')$job$);
end $$;

notify pgrst, 'reload schema';
