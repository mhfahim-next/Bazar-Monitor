import { ArrowLeftIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/change";
import { DistrictBars } from "@/components/district-bars";
import { DistrictSelect } from "@/components/district-select";
import { HistoryChart } from "@/components/history-chart";
import { KeepButtons } from "@/components/keep-buttons";
import { Loading } from "@/components/loading";
import { Panel } from "@/components/panel";
import { ProductIcon } from "@/components/product-icon";
import { RecentList } from "@/components/recent-list";
import { ShareButton } from "@/components/share-button";
import { buttonVariants } from "@/components/ui/button";
import { currentDistrict, districtPrices, listDistricts, listProducts, marketPrices, officialLatest, priceHistory, priceOverview, recentReports } from "@/lib/db";
import { change, dayLabel, dhakaToday, num, taka, takaRange } from "@/lib/format";
import { GOV_PAGE, govPrices } from "@/lib/gov";
import { GOV_GOODS } from "@/lib/gov-prices";
import { ENOUGH, priceIn } from "@/lib/units";

const RANGES = [[30, "৩০ দিন"], [90, "৩ মাস"], [365, "১ বছর"]] as const;
const SEGMENT =
  "rounded-lg px-3.5 py-2 text-[15px] font-medium text-muted-foreground hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-sm";

const TCB = "https://tcb.gov.bd/pages/daily-rmps";

/** A shared link carries the price itself, so it is readable without opening it. */
export async function generateMetadata({ params, searchParams }: PageProps<"/product/[id]">): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const p = (await listProducts()).find((x) => x.id === id);
  if (!p) return {};
  const district = await currentDistrict(query.district);
  const unit = p.units.find((u) => u === query.unit) ?? p.unit_bn;
  const now = priceIn(await priceOverview(district?.id ?? null), id, unit)?.median;
  const title = now ? `${district?.name_bn ?? "সারা দেশ"}, ${p.name_bn}: ${taka(now)} প্রতি ${unit}` : `${p.name_bn}: কোন জেলায় কত দাম`;
  const description = `${p.name_bn} প্রতি ${unit} কত, জেলা ধরে দাম আর দামের ইতিহাস।`;
  // Setting openGraph here drops the picture from app/opengraph-image.png, so it is named again.
  return { title, description, openGraph: { title, description, images: "/opengraph-image.png" } };
}

export default function Page(props: PageProps<"/product/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ProductView {...props} />
    </Suspense>
  );
}

async function ProductView({ params, searchParams }: PageProps<"/product/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [products, districts, district] = await Promise.all([listProducts(), listDistricts(), currentDistrict(query.district)]);
  const product = products.find((p) => p.id === id);
  if (!product) notFound();
  const place = district?.id ?? null;
  const unit = product.units.find((u) => u === query.unit) ?? product.unit_bn;
  const days = RANGES.find(([d]) => String(d) === query.days)?.[0] ?? 30;
  const [overview, history, byDistrict, recent, markets, official, gov] = await Promise.all([
    priceOverview(place), priceHistory(id, unit, place, days), districtPrices(id, unit, 30), recentReports(id, place, 8),
    place ? marketPrices(id, unit, place) : [], officialLatest(id), govPrices(place),
  ]);
  const govRows = gov?.prices.filter((g) => g.product_id === id) ?? [];
  const now = priceIn(overview, id, unit);
  const here = (u: string, d: number = days) => `/product/${id}?district=${place ?? "all"}&days=${d}&unit=${u}`;
  const tcb = official.find((o) => o.unit_bn === unit);
  // The picture travels without its context, so it mentions a change only when several prices back it.
  const pct = now && now.reports >= ENOUGH && (now.prev_reports ?? 0) >= ENOUGH ? change(now.median, now.prev_median) : null;
  const where = district ? district.name_bn : "সারা দেশ";

  return (
    <div className="grid gap-5">
      <Link href={`/?district=${place ?? "all"}`} className="flex w-fit items-center gap-1.5 py-1 text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden />দামের তালিকা
      </Link>

      <div className="grid gap-5 rounded-2xl border bg-card p-5 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-8 md:p-6">
        <div className="flex items-center gap-4">
          <ProductIcon id={product.picture} category={product.category_id} className="size-24 rounded-2xl md:size-32" />
          <div className="grid justify-items-start gap-2">
            <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{product.name_bn}</h1>
            <DistrictSelect districts={districts} value={place} />
          </div>
        </div>
        <div className="md:border-l md:pl-8">
          {product.units.length > 1 && (
            <nav aria-label="কী হিসাবে" className="mb-4 flex w-fit rounded-xl bg-muted p-1">
              {product.units.map((u) => (
                <Link key={u} scroll={false} aria-current={u === unit || undefined} href={here(u)} className={SEGMENT}>{u} হিসাবে</Link>
              ))}
            </nav>
          )}
          {now?.median ? (
            <>
              <p><strong className="text-6xl leading-none font-extrabold">{taka(now.median)}</strong> <span className="text-lg">প্রতি {unit}</span></p>
              <p className="mt-2 mb-2 text-muted-foreground">
                {now.low !== now.high && <>বেশির ভাগ দিয়েছেন {taka(now.low!)} থেকে {taka(now.high!)}। </>}
                গত ৭ দিনের {num(now.reports)}টি দাম।
              </p>
              <Change now={now.median} before={now.prev_median} long />
            </>
          ) : (
            <>
              {now?.last_price && <p><strong className="text-6xl leading-none font-extrabold text-muted-foreground">{taka(now.last_price)}</strong> <span className="text-lg">প্রতি {unit}</span></p>}
              <p className="mt-2 text-muted-foreground">
                {now?.last_price ? `এটা ${dayLabel(now.last_on!)} তারিখের দাম। গত ৭ দিনে নতুন দাম আসেনি।` : `এখানকার ${product.units.length > 1 ? `${unit} হিসাবে ` : ""}দাম এখনো কেউ দেয়নি। আপনি কিনে থাকলে প্রথম দামটা দিন।`}
              </p>
            </>
          )}
        </div>
        <Link href={`/add?product=${id}&unit=${unit}${place ? `&district=${place}` : ""}`} className={buttonVariants({ size: "lg" })}>
          <PlusIcon aria-hidden />দাম দিন
        </Link>
        <div className="flex flex-wrap gap-2 border-t pt-4 md:col-span-3">
          {now?.median && (
            <ShareButton path={`/product/${id}?district=${place ?? "all"}&unit=${encodeURIComponent(unit)}`} card={{
              name: product.name_bn, picture: product.picture, category: product.category_id, place: where, unit,
              price: taka(now.median), day: dayLabel(dhakaToday()), up: (pct ?? 0) > 0,
              change: pct === null ? null : `আগের সপ্তাহের চেয়ে ${num(Math.abs(pct))}% ${pct > 0 ? "বেড়েছে" : "কমেছে"}`,
            }} />
          )}
          <KeepButtons id={id} unit={unit} />
        </div>
      </div>

      {gov && GOV_GOODS[id] && (
        <Panel
          title={`সরকারি দাম, ${district ? where : "সারা দেশের গড়"}`}
          hint="কৃষি বিপণন অধিদপ্তরের খুচরা দাম, ওদের দেওয়া নামে। ক্রেতাদের দামের সঙ্গে মেশানো হয়নি।"
          action={<a href={GOV_PAGE} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">উৎস দেখুন</a>}
        >
          {govRows.length ? (
            <ul className="divide-y">
              {govRows.map((g) => (
                <li key={g.name} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="min-w-0 wrap-anywhere">{g.name} <span className="text-sm text-muted-foreground">{dayLabel(g.on_date)}</span></span>
                  <span className="whitespace-nowrap"><b className="tabular-nums">{takaRange(g.low, g.high)}</b> <span className="text-sm text-muted-foreground">/{g.unit_bn}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              {gov.failed ? "সরকারি দাম এখন আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা হবে।" : "এখানে কয়েক দিনের মধ্যে এই পণ্যের সরকারি দাম প্রকাশ হয়নি।"}
            </p>
          )}
        </Panel>
      )}

      {tcb && (
        <p className="rounded-2xl border bg-card px-5 py-3.5">
          <b>সরকারি তালিকায় (TCB), ঢাকা মহানগর:</b> {tcb.low === tcb.high ? taka(tcb.low) : `${taka(tcb.low)} থেকে ${taka(tcb.high)}`} প্রতি {unit}, {dayLabel(tcb.on_date)}।{" "}
          <a href={TCB} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">TCB-র পাতা</a>
        </p>
      )}

      <Panel
        title={`দামের ইতিহাস, ${where}`}
        hint={`রেখা হলো দিনের মাঝামাঝি দাম, হালকা অংশ কম থেকে বেশি। প্রতি ${unit} টাকায়।`}
        action={
          <div className="flex rounded-xl bg-muted p-1">
            {RANGES.map(([d, label]) => (
              <Link key={d} scroll={false} aria-current={d === days || undefined} href={here(unit, d)}
                className={SEGMENT}>{label}</Link>
            ))}
          </div>
        }
      >
        <HistoryChart data={history} unit={unit} />
      </Panel>

      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="কোন জেলায় কত" hint="গত ৩০ দিনের মাঝামাঝি দাম। জেলায় চাপ দিলে তার ইতিহাস দেখা যাবে।">
          <DistrictBars rows={byDistrict} districts={districts} product={id} unit={unit} current={place} />
        </Panel>
        <div className="grid min-w-0 gap-5">
        {district && (
          <Panel title={`${district.name_bn}: কোন বাজারে কত`} hint="গত ৩০ দিনের মাঝামাঝি দাম, কম দাম আগে।">
            {markets.length ? (
              <ul className="divide-y">
                {markets.slice(0, 12).map((m) => (
                  <li key={m.market_name} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="min-w-0 wrap-anywhere">{m.market_name} <span className="text-sm text-muted-foreground">{num(m.reports)}টি দাম</span></span>
                    <b className="tabular-nums">{taka(m.median)}</b>
                  </li>
                ))}
              </ul>
            ) : <p className="py-4 text-muted-foreground">বাজারের নামসহ কেউ দাম দেয়নি। দাম দেওয়ার সময় বাজারের নাম লিখলে এখানে তুলনা দেখা যাবে।</p>}
          </Panel>
        )}
        <Panel title="সবশেষ দেওয়া দাম">
          <RecentList rows={recent} products={products} districts={districts} today={dhakaToday()} showProduct={false} />
        </Panel>
        </div>
      </div>
    </div>
  );
}
