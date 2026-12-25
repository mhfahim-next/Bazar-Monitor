-- A buyer can say which kind of a product it was: আমন or বোরো among the coarse rice, small or large among the fish.
-- The kinds and their ids are the department's own (GOV_GOODS in lib/gov-prices.ts), so buyers' and official prices line up.
-- Only products with a real choice are here. The kind may be left out: many people do not know it.

create table public.product_kinds (
  id int primary key,
  product_id text not null references public.products (id),
  sort int not null,
  name_bn text not null,
  unique (product_id, name_bn)
);
alter table public.product_kinds enable row level security;
revoke all on public.product_kinds from anon, authenticated;

insert into public.product_kinds (id, product_id, sort, name_bn) values
(943,'alu',1,'আলু (দেশীয়)'),
(942,'alu',2,'আলু (দেশীয়) - পুরানো'),
(945,'alu',3,'আলু (হল্যান্ড) - সাদা'),
(944,'alu',4,'আলু (হলান্ড)- সাদা (পুরানো)'),
(947,'alu',5,'আলু (হল্যান্ড) - লাল'),
(946,'alu',6,'আলু (হল্যান্ড) - লাল (পুরানো)'),
(21014,'alu',7,'আলু-আমদানীকৃৃত'),
(950,'begun',1,'বেগুন- সাধারণ মানসম্পন্ন'),
(949,'begun',2,'বেগুন - উচ্চ মানসম্পন্ন'),
(981,'tomato',1,'টমেটো'),
(983,'tomato',2,'টমেটো (আমদানিকৃত)'),
(837,'kacha-morich',1,'কাঁচা মরিচ (দেশীয়)'),
(21012,'kacha-morich',2,'কাঁচা মরিচ (আমদানিকৃৃত)'),
(976,'shosha',1,'শসা-দেশি'),
(975,'shosha',2,'শসা-হাইব্রিড'),
(956,'korola',1,'করল্লা'),
(955,'korola',2,'উচ্ছে'),
(979,'shim',1,'শীম সাধারণমানের'),
(978,'shim',2,'শীম উন্নতমানের'),
(988,'mula',1,'মুলা (দেশীয়)'),
(989,'mula',2,'মূলা (চায়না)'),
(926,'lebu',1,'এলাচি লেবু'),
(927,'lebu',2,'কাগজী লেবু'),
(879,'rui',1,'রুই-দেশী- ছোট (১.৫০-২.০০ কেজি)'),
(878,'rui',2,'রুই-দেশীয়- মাঝারি (২.৫০- ৪.৫০ কেজি)'),
(877,'rui',3,'রুই-দেশীয়- বড় (৫ কেজির উপরে)'),
(881,'rui',4,'রুই- আমদানীকৃত-ছোট (১.৫০-২.০০ কেজি)'),
(880,'rui',5,'রুই- আমদানীকৃত-মাঝারি(২.৫০-৪.৫০ কেজি)'),
(882,'rui',6,'রুই-আমদানীকৃত- বড় (৫ কেজির উপরে)'),
(885,'katla',1,'কাতল- ছোট (১.৫০-২.০০ কেজি)'),
(884,'katla',2,'কাতল- মাঝারি (২.৫০-৪.৫০ কেজি)'),
(883,'katla',3,'কাতল- বড় (৫ কেজির উপরে)'),
(886,'katla',4,'কাতল(দেশীয়)'),
(887,'katla',5,'কাতল(আমদানীকৃত)'),
(897,'pangash',1,'পাংগাস- ছোট'),
(896,'pangash',2,'পাংগাস- বড়'),
(901,'chingri',1,'চিংড়ী- ছোট'),
(899,'chingri',2,'চিংড়ী- বাগদা'),
(889,'mrigel',1,'মৃগেল- ছোট'),
(888,'mrigel',2,'মৃগেল- বড়'),
(893,'boal',1,'বোয়াল- ছোট'),
(892,'boal',2,'বোয়াল- বড়'),
(891,'ayre',1,'আইড়- ছোট'),
(890,'ayre',2,'আইড়- বড়'),
(686,'shutki',1,'শুকনা- লইট্যা'),
(689,'shutki',2,'শুকনা- মাছ- কাচ্কী'),
(687,'shutki',3,'শুকনা- পুঁটি'),
(688,'shutki',4,'শুকনা মাছ- চিংড়ী'),
(684,'shutki',5,'শুকনা- রূপ চাঁন্দা'),
(685,'shutki',6,'শুকনা- সুরমা'),
(675,'deshi-murgi',1,'দেশী মুরগি - ছোট (৫০০-৬৫০ গ্রাম)'),
(674,'deshi-murgi',2,'দেশী মুরগি - মাঝারি (৭০০-৮৫০ গ্রাম)'),
(673,'deshi-murgi',3,'দেশী মুরগি - বড় (৯০০ গ্রামের উপরে)'),
(733,'hash',1,'দেশি হাঁস- ছোট(৫০০ - ৬০০ গ্রাম)'),
(732,'hash',2,'দেশি হাঁস- মাঝারি(৭০০ - ৮৫০ গ্রাম)'),
(731,'hash',3,'দেশি হাঁস- বড়(জ্যান্ত ৯০০ গ্রামের বেশি)'),
(1008,'hash',4,'হাঁস'),
(682,'dim',1,'ডিম ফার্ম- লাল'),
(683,'dim',2,'ডিম ফার্ম- সাদা'),
(831,'peyaj',1,'পেঁয়াজ- দেশীয়'),
(833,'peyaj',2,'পেঁয়াজ'),
(834,'roshun',1,'রসুন (দেশীয়) -বড়'),
(836,'roshun',2,'রসুন (আমদানীকৃত)'),
(835,'roshun',3,'রসুুন - এক কোয়া'),
(839,'ada',1,'আদা (দেশীয়)'),
(838,'ada',2,'আদা (দেশীয়) -পুরাতন'),
(840,'ada',3,'আদা (আমদানীকৃত)'),
(749,'shukna-morich',1,'শুকনো মরিচ (দেশি) - সাধারণ'),
(643,'shukna-morich',2,'শুকনা মরিচ (দেশীয়) - উচ্চমান সম্পন্ন'),
(748,'shukna-morich',3,'শুকনো মরিচ (আমদানি করা) - সাধারণ'),
(744,'shukna-morich',4,'শুকনা মরিচ (বগুড়া/রংপুর)- সাধারণ'),
(639,'shukna-morich',5,'শুকনা মরিচ (বগুড়া/রংপুর) - উচ্চমান সম্পন্ন'),
(745,'shukna-morich',6,'শুকনো লঙ্কা (বরিশাল/রায়পুর/চাঁদপুর)- সাধারণ'),
(640,'shukna-morich',7,'শুকনা মরিচ (বরিশাল/রায়পুর/চাঁদপুর) - উচ্চমান সম্পন্ন'),
(746,'shukna-morich',8,'শুকনো মরিচ (চট্টগ্রাম)- সাধারণ'),
(641,'shukna-morich',9,'শুকনা মরিচ (চট্টগ্রাম) - উচ্চমান সম্পন্ন'),
(747,'shukna-morich',10,'শুকনো মরিচ (বাট্টাকান্দি)- সাধারণ'),
(642,'shukna-morich',11,'শুকনা মরিচ (বাট্টাকান্দি) - উচ্চমান সম্পন্ন'),
(842,'elach',1,'এলাচ - ছোট'),
(841,'elach',2,'এলাচ - বড়'),
(604,'mota-chal',1,'চাল -আমন - মোটা'),
(616,'mota-chal',2,'চাল -বোরো - হাইব্রিড - মোটা'),
(1015,'mota-chal',3,'চাল-বোরো -মোটা'),
(613,'mota-chal',4,'চাল -আমন - হাইব্রিড - মোটা'),
(1004,'mota-chal',5,'চাল-আউশ-মোটা'),
(619,'mota-chal',6,'চাল -আউশ - হাইব্রিড - মোটা'),
(627,'atta',1,'আটা (লুজ) - সাদা'),
(628,'atta',2,'আটা (প্যাকেটজাত)'),
(630,'atta',3,'আটা (লুজ) - লাল'),
(736,'moyda',1,'ময়দা (লুজ)'),
(738,'moyda',2,'ময়দা (প্যাকেটজাত)'),
(798,'moshur-dal',1,'মশুর (আমদানীকৃত) সাধারণ মান'),
(797,'moshur-dal',2,'মশুর (আমদানীকৃত) উন্নতমানের'),
(2994,'moshur-dal',3,'মসুর ডাল -দেশি-আস্ত'),
(21013,'moshur-dal',4,'মসুর ডাল -দেশি-ভাঙ্গা'),
(799,'mug-dal',1,'মুগ ডাল (দেশি)'),
(800,'mug-dal',2,'মুগ ডাল (আমদানিকৃত)'),
(788,'mug-dal',3,'ছোট মুগ ডাল (দেশি) - উন্নত মানের'),
(789,'mug-dal',4,'ছোট মুগ ডাল (দেশি - সাধারণ)'),
(801,'chola',1,'ছোলা (আস্ত)'),
(21017,'chola',2,'ছোলা (আমদানীকৃত)'),
(21016,'chola',3,'ছোলা (সাধারণমানের)'),
(21015,'chola',4,'ছোলা দেশী-উন্নতমানের'),
(794,'mashkolai',1,'মাশ কালাই (ভাঙা)'),
(793,'mashkolai',2,'মাশ কালাই (আস্ত)'),
(796,'mashkolai',3,'মাশ কালাই (ভাঙা) দেশি'),
(795,'mashkolai',4,'মাশ কালাই (আস্ত) দেশি'),
(818,'soyabin-tel',1,'তৈল- সয়াবিন(খোলা)'),
(21008,'soyabin-tel',2,'সয়াবিন তৈল (১ লিটার বোতল)'),
(21009,'soyabin-tel',3,'সয়াবিন তৈল (৫ লিটার বোতল)'),
(816,'shorishar-tel',1,'তৈল- সরিষা-দেশীয় -সাধারণ'),
(815,'shorishar-tel',2,'তৈল- সরিষা-আমদানীকৃত - উন্নতমানের'),
(817,'shorishar-tel',3,'তৈল- সরিষা -আমদানীকৃত'),
(759,'chini',1,'চিনি- আমদানীকৃত'),
(760,'chini',2,'চিনি- দেশী'),
(764,'lobon',1,'আয়োডিনযুক্ত লবণ (প্যাকেটজাত)'),
(765,'lobon',2,'আয়োডিনযুক্ত লবণ (খোলা) - সাধারণ'),
(767,'gur',1,'আখের গুড় (লাল চিনি)'),
(768,'gur',2,'খেজুরের গুড় (লাল চিনি)'),
(934,'kola',1,'কলা-সাগর - সাধারণ'),
(933,'kola',2,'কলা- সাগর উন্নতমানের'),
(21004,'peyara',1,'পেয়ারা (থাই)'),
(707,'peyara',2,'পেয়ারা (কাজী)'),
(693,'peyara',3,'পেঁয়ারা'),
(696,'apel',1,'আপেল'),
(705,'apel',2,'আপেল (ভারত)'),
(706,'apel',3,'আপেল (পাকিস্তান)'),
(918,'am',1,'আম- হিমসাগর'),
(919,'am',2,'আম- ল্যাংড়া'),
(922,'am',3,'আম- আম্রপালি'),
(917,'am',4,'আম- গোপালভোগ'),
(920,'am',5,'আম- ফজলী'),
(921,'am',6,'আম- আশ্বিনী'),
(916,'am',7,'আম- গুটি'),
(924,'kathal',1,'কাঠাল-ছোট'),
(923,'kathal',2,'কাঁঠাল- বড় (৪ কেজির উপরে)'),
(702,'lichu',1,'লিচু'),
(709,'lichu',2,'লিচু (আমদানিকৃত )'),
(937,'anarosh',1,'আনারস- দেশীয়'),
(935,'anarosh',2,'আনারস- ক্যালেংগা'),
(936,'anarosh',3,'আনারস- জলডবু'),
(929,'paka-pepe',1,'পাঁকা পেঁপে(ছোট)'),
(928,'paka-pepe',2,'পাঁকা পেঁপে(বড়)'),
(699,'boroi',1,'বরই'),
(708,'boroi',2,'বরোই-কুল (আমদানিকৃত )'),
(940,'tetul',1,'তেঁতুল- বীচিসহ'),
(941,'tetul',2,'তেঁতুল- বীচিছাড়া');

alter table public.price_reports add column kind_id int references public.product_kinds (id);

create function public.list_kinds() returns table (id int, product_id text, name_bn text)
language sql stable security definer set search_path = ''
as $$ select k.id, k.product_id, k.name_bn from public.product_kinds k order by k.product_id, k.sort $$;

-- What buyers paid for each kind of one product. Prices without a kind are left out.
create function public.kind_prices(p_product text, p_district text default null, p_days int default 30, p_unit text default null)
returns table (kind int, name_bn text, median float8, reports int)
language sql stable security definer set search_path = ''
as $$
  select k.id, k.name_bn, percentile_cont(0.5) within group (order by pr.unit_price::float8), count(*)::int
  from public.price_reports pr join public.product_kinds k on k.id = pr.kind_id
  where not pr.hidden and pr.product_id = p_product
    and pr.unit_bn = coalesce(p_unit, (select p.unit_bn from public.products p where p.id = p_product))
    and (p_district is null or pr.district_id = p_district)
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
  group by k.id order by k.sort
$$;

-- ---------- the same functions as before, now with the kind ----------
drop function public.recent_reports(text, text, int);
drop function public.my_reports(int);
drop function public.submit_price(text, text, numeric, numeric, date, text, text);
drop function public.admin_reports(text, int);

create function public.recent_reports(p_product text default null, p_district text default null, p_limit int default 10)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, unit_price float8, bought_on text,
               kind_bn text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_bn, pr.unit_price::float8,
         to_char(pr.bought_on, 'YYYY-MM-DD'), k.name_bn
  from public.price_reports pr left join public.product_kinds k on k.id = pr.kind_id
  where not pr.hidden
    and (p_product is null or pr.product_id = p_product)
    and (p_district is null or pr.district_id = p_district)
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 50)
$$;

create function public.my_reports(p_limit int default 100)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, quantity float8,
               total_price float8, unit_price float8, bought_on text, kind_bn text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_bn, pr.quantity::float8,
         pr.total_price::float8, pr.unit_price::float8, to_char(pr.bought_on, 'YYYY-MM-DD'), k.name_bn
  from public.price_reports pr left join public.product_kinds k on k.id = pr.kind_id
  where pr.user_id = auth.uid()
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 200)
$$;

create function public.submit_price(
  p_product text, p_district text, p_quantity numeric, p_total numeric,
  p_bought_on date default null, p_market text default null, p_unit text default null, p_kind int default null
) returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_day date := coalesce(p_bought_on, public.bd_today());
  v_market text := nullif(btrim(regexp_replace(p_market, '\s+', ' ', 'g')), '');
  v_unit text;
  v_min numeric;
  v_max numeric;
  v_id bigint;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select unit_bn, min_price, max_price into v_unit, v_min, v_max
  from public.products where id = p_product and active;
  if not found then raise exception 'UNKNOWN_PRODUCT'; end if;
  if p_unit <> v_unit then
    select unit_bn, min_price, max_price into v_unit, v_min, v_max
    from public.product_units where product_id = p_product and unit_bn = p_unit;
    if not found then raise exception 'UNKNOWN_UNIT'; end if;
  end if;
  if p_kind is not null and not exists (select 1 from public.product_kinds where id = p_kind and product_id = p_product) then
    raise exception 'UNKNOWN_KIND';
  end if;
  if not exists (select 1 from public.districts where id = p_district) then
    raise exception 'UNKNOWN_DISTRICT';
  end if;
  if p_quantity is null or p_total is null
     or not (p_quantity >= 0.05 and p_quantity <= 1000)
     or not (p_total > 0 and p_total <= 1000000) then
    raise exception 'BAD_NUMBER';
  end if;
  if not (p_total / p_quantity between v_min and v_max) then
    raise exception 'PRICE_OUT_OF_RANGE';
  end if;
  if v_day > public.bd_today() or v_day < public.bd_today() - 30 then
    raise exception 'BAD_DATE';
  end if;
  -- The market name is shown publicly: no links, no phone numbers.
  if char_length(v_market) > 60 or v_market ~* '[0-9০-৯][0-9০-৯ -]{4,}|https?:|www\.' then
    raise exception 'BAD_MARKET';
  end if;

  -- One submission at a time per person, so the limits below cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.price_reports
      where user_id = v_user and created_at > now() - interval '1 day') >= 60 then
    raise exception 'DAILY_LIMIT';
  end if;
  if (select count(*) from public.price_reports
      where user_id = v_user and product_id = p_product and bought_on = v_day) >= 3 then
    raise exception 'PRODUCT_LIMIT';
  end if;

  insert into public.price_reports
    (product_id, unit_bn, district_id, user_id, market_name, quantity, total_price, bought_on, kind_id)
  values (p_product, v_unit, p_district, v_user, v_market, p_quantity, p_total, v_day, p_kind)
  returning id into v_id;
  return v_id;
end $$;

create function public.admin_reports(p_kind text default 'flagged', p_limit int default 50)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, unit_price float8,
               bought_on text, quantity float8, total_price float8, flags int, usual float8, hidden boolean, kind_bn text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  with usual as (
    select pr.product_id, pr.unit_bn, count(*) as n,
           percentile_cont(0.5) within group (order by pr.unit_price::float8) as price
    from public.price_reports pr
    where not pr.hidden and pr.bought_on > public.bd_today() - 30
    group by pr.product_id, pr.unit_bn
  ), r as (
    select pr.*, u.price as usual_price, u.n as usual_n,
           (select count(*) from public.report_flags f where f.report_id = pr.id)::int as flag_count
    from public.price_reports pr
    left join usual u on u.product_id = pr.product_id and u.unit_bn = pr.unit_bn
    where case p_kind
            when 'flagged' then pr.reviewed_at is null
              and exists (select 1 from public.report_flags f where f.report_id = pr.id)
            when 'odd' then not pr.hidden and pr.reviewed_at is null and u.n >= 3
              and pr.bought_on > public.bd_today() - 30
              and (pr.unit_price > u.price * 2 or pr.unit_price < u.price / 2)
            when 'hidden' then pr.hidden
            else true
          end
  )
  select r.id, r.product_id, r.district_id, r.market_name, r.unit_bn, r.unit_price::float8,
         to_char(r.bought_on, 'YYYY-MM-DD'), r.quantity::float8, r.total_price::float8, r.flag_count,
         case when r.usual_n >= 3 then r.usual_price end, r.hidden, k.name_bn
  from r left join public.product_kinds k on k.id = r.kind_id
  order by case when p_kind = 'flagged' then r.flag_count else 0 end desc, r.id desc
  limit least(greatest(p_limit, 1), 200);
end $$;

revoke execute on function
  public.list_kinds(), public.kind_prices(text, text, int, text), public.recent_reports(text, text, int), public.my_reports(int),
  public.submit_price(text, text, numeric, numeric, date, text, text, int), public.admin_reports(text, int)
  from public, anon, authenticated;
grant execute on function
  public.list_kinds(), public.kind_prices(text, text, int, text), public.recent_reports(text, text, int)
  to anon, authenticated;
grant execute on function
  public.my_reports(int), public.submit_price(text, text, numeric, numeric, date, text, text, int), public.admin_reports(text, int)
  to authenticated;

-- Tell the API about the new functions right away.
notify pgrst, 'reload schema';
