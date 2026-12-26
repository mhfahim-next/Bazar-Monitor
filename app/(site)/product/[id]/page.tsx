import { ArrowLeftIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/change";
import { DistrictCompare } from "@/components/district-compare";
import { DistrictSelect } from "@/components/district-select";
import { HistoryChart } from "@/components/history-chart";
import { KeepButtons } from "@/components/keep-buttons";
import { ProductLoading } from "@/components/loading";
import { Panel } from "@/components/panel";
import { ProductIcon } from "@/components/product-icon";
import { QuickLink } from "@/components/quick-link";
import { RecentList } from "@/components/recent-list";
import { ShareButton } from "@/components/share-button";
import { Source } from "@/components/source-dot";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { today } from "@/lib/cache";
import { currentDistrict, districtPrices, historyRanges, kindPrices, listDistricts, listProducts, marketPrices, officialLatest, priceHistory, priceOverview, recentReports } from "@/lib/db";
import { FIXED, change, dateLabel, dayLabel, num, taka, takaRange } from "@/lib/format";
import { GOV_PAGE, govCompare, govHistory, govPrices } from "@/lib/gov";
import { GOV_GOODS } from "@/lib/gov-prices";
import { RANGES } from "@/lib/history";
import { ENOUGH, priceIn } from "@/lib/units";
import { cn } from "@/lib/utils";

const SEGMENTS = "flex w-fit rounded-full bg-muted p-1";
const SEGMENT =
  "rounded-full px-3.5 max-sm:px-2 py-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-sm";

const TCB = "https://tcb.gov.bd/pages/daily-rmps";

/** A shared link carries the price itself, so it is readable without opening it. */
export async function generateMetadata({ params, searchParams }: PageProps<"/product/[id]">): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const p = (await listProducts()).find((x) => x.id === id);
  if (!p) return {};
  const district = await currentDistrict(query.district);
  const unit = p.units.find((u) => u === query.unit) ?? p.unit_bn;
  const [buyers, gov] = await Promise.all([priceOverview(district?.id ?? null), govPrices(district?.id ?? null)]);
  const now = priceIn(buyers, id, unit)?.median;
  const kinds = gov?.prices.filter((g) => g.product_id === id) ?? [];
  const official = kinds.find((g) => g.unit_bn === unit) ?? kinds[0];
  const where = district?.name_bn ?? "সারা দেশ";
  const description = [
    `${p.name_bn} (${p.name_en}), ${where}:`,
    now && `ক্রেতাদের দেওয়া দাম ${taka(now)} প্রতি ${unit}।`,
    official && `সরকারি খুচরা দাম ${takaRange(official.low, official.high)} প্রতি ${official.unit_bn}, ${dateLabel(official.on_date)}${official.fixed ? `, ${FIXED}` : ""}।`,
    "কোন জেলায় কত, আর আগে কত ছিল দেখুন।",
  ].filter(Boolean).join(" ");
  const shared = now ? `${where}, ${p.name_bn}: ${taka(now)} প্রতি ${unit}` : official ? `${where}, ${p.name_bn}: ${takaRange(official.low, official.high)} প্রতি ${official.unit_bn}` : `${p.name_bn}: কোন জেলায় কত দাম`;
  return {
    title: `${p.name_bn}: আজকের দাম, ${where}`, description,
    // One address for each district, whatever else is chosen on the page. A district without any price yet says nothing of its own.
    alternates: { canonical: `/product/${id}${district && (now || official) ? `?district=${district.id}` : ""}` },
    // Setting openGraph here drops the picture from app/opengraph-image.png, so it is named again.
    openGraph: { title: shared, description, images: "/opengraph-image.png" },
  };
}

export default function Page(props: PageProps<"/product/[id]">) {
  return (
    <Suspense fallback={<ProductLoading />}>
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
  const [day, offered] = await Promise.all([today(), historyRanges()]);
  const ranges = RANGES.filter(([d]) => offered.includes(d));
  const days = ranges.find(([d]) => String(d) === query.days)?.[0] ?? ranges[0][0];
  const [overview, history, byDistrict, recent, markets, tcbPrices, gov, kinds] = await Promise.all([
    priceOverview(place), priceHistory(id, unit, place, days), districtPrices(id, unit, 30), recentReports(id, place, 8),
    place ? marketPrices(id, unit, place) : [], officialLatest(id), govPrices(place), kindPrices(id, unit, place),
  ]);
  const govRows = gov?.prices.filter((g) => g.product_id === id) ?? [];
  // The kind whose history is shown: the one picked, else the first with a price now (in the same unit if there is one), else the usual one.
  const kind = (GOV_GOODS[id] ?? []).find(([n]) => String(n) === query.gov)?.[0] ?? (govRows.find((g) => g.unit_bn === unit) ?? govRows[0])?.good ?? GOV_GOODS[id]?.[0][0];
  const [govDays, places] = await Promise.all([gov && kind ? govHistory(place, kind, days) : [], govCompare(id)]);
  const now = priceIn(overview, id, unit);
  const here = (u: string, d: number = days, g = query.gov ? kind : undefined) =>
    `/product/${id}?district=${place ?? "all"}&days=${d}&unit=${u}${g ? `&gov=${g}` : ""}`;
  const official = !!gov && !!GOV_GOODS[id];
  const shown = govRows.find((g) => g.good === kind);
  const kindName = shown?.name ?? GOV_GOODS[id]?.find(([n]) => n === kind)?.[2];
  // Two prices share a chart only when they are for the same amount.
  const officialUnit = shown?.unit_bn ?? unit;
  const sameUnit = officialUnit === unit;
  const tcb = tcbPrices.find((o) => o.unit_bn === unit);
  // The picture travels without its context, so it mentions a change only when several prices back it.
  const pct = now && now.reports >= ENOUGH && (now.prev_reports ?? 0) >= ENOUGH ? change(now.median, now.prev_median) : null;
  const where = district ? district.name_bn : "সারা দেশ";

  return (
    <div className="grid gap-5">
      <QuickLink href={`/?district=${place ?? "all"}`} className="flex w-fit items-center gap-1.5 py-1 text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden />দামের তালিকা
      </QuickLink>

      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <ProductIcon id={product.picture} category={product.category_id} className="size-20 rounded-2xl sm:size-24" />
          <div className="grid justify-items-start gap-2">
            <h1 className="text-3xl leading-tight font-bold sm:text-[2.75rem]">{product.name_bn}</h1>
            <DistrictSelect districts={districts} value={place} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {now?.median && (
            <ShareButton path={`/product/${id}?district=${place ?? "all"}&unit=${encodeURIComponent(unit)}`} card={{
              name: product.name_bn, picture: product.picture, category: product.category_id, place: where, unit,
              price: taka(now.median), day: dayLabel(day), up: (pct ?? 0) > 0,
              change: pct === null ? null : `আগের সপ্তাহের চেয়ে ${num(Math.abs(pct))}% ${pct > 0 ? "বেড়েছে" : "কমেছে"}`,
            }} />
          )}
          <KeepButtons id={id} unit={unit} />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <PriceBox className={official ? "" : "md:col-span-2"} title="ক্রেতাদের দাম" action={product.units.length > 1 && (
          <nav aria-label="কী হিসাবে" className={SEGMENTS}>
            {product.units.map((u) => (
              <QuickLink key={u} scroll={false} aria-current={u === unit || undefined} href={here(u)} className={SEGMENT}>{u}</QuickLink>
            ))}
          </nav>
        )}>
          {now?.median ? (
            <>
              <Amount unit={unit}>{taka(now.median)}</Amount>
              <p className="text-muted-foreground">
                {now.reports > 1 ? `গত ৭ দিনের ${num(now.reports)}টি দামের মাঝামাঝি।` : "গত ৭ দিনে একজনের দেওয়া দাম।"}{now.low !== now.high && <> বেশির ভাগ দিয়েছেন {taka(now.low!)} থেকে {taka(now.high!)}।</>}
              </p>
              <Change now={now.median} before={now.prev_median} long />
            </>
          ) : (
            <>
              {now?.last_price && <Amount unit={unit} muted>{taka(now.last_price)}</Amount>}
              <p className="text-muted-foreground">
                {now?.last_price ? `এটা ${dateLabel(now.last_on!)} তারিখের দাম। গত ৭ দিনে নতুন দাম আসেনি।` : `এখানকার ${product.units.length > 1 ? `${unit} হিসাবে ` : ""}দাম এখনো কেউ দেয়নি। আপনি কিনে থাকলে প্রথম দামটা দিন।`}
              </p>
            </>
          )}
          {kinds.length > 0 && (
            <div className="w-full">
              <h3 className="text-sm font-medium text-muted-foreground">ধরন অনুযায়ী, গত ৩০ দিনে</h3>
              <ul className="divide-y">
                {kinds.map((k) => (
                  <li key={k.kind} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="min-w-0 wrap-anywhere">{k.name_bn} <span className="text-sm text-muted-foreground">{num(k.reports)}টি দাম</span></span>
                    <span className="whitespace-nowrap"><b className="tabular-nums">{taka(k.median)}</b><span className="text-sm text-muted-foreground">/{unit}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <QuickLink href={`/add?product=${id}&unit=${unit}${query.gov && kind ? `&kind=${kind}` : ""}${place ? `&district=${place}` : ""}`} className={cn(buttonVariants(), "mt-auto w-full")}>
            <PlusIcon aria-hidden />আপনার দাম দিন
          </QuickLink>
        </PriceBox>

        {official && (
          // On a phone the price that exists comes first.
          <PriceBox official className={now?.median ? "" : "max-md:order-first"} title={district ? "সরকারি দাম" : "সরকারি দাম, সারা দেশের গড়"}
            action={<a href={GOV_PAGE} target="_blank" rel="noreferrer" className="text-[15px] font-medium underline underline-offset-4">উৎস</a>}>
            {shown ? (
              <>
                <Amount unit={shown.unit_bn}>{takaRange(shown.low, shown.high)}</Amount>
                <p className="text-muted-foreground">
                  {govRows.length > 1 ? "" : `${shown.name}। `}কৃষি বিপণন অধিদপ্তরের খুচরা দাম, {dateLabel(shown.on_date)}।{shown.fixed && " অধিদপ্তরের লেখায় ভুল ছিল মনে হওয়ায় আমরা দামটা সংশোধন করেছি।"}
                </p>
                {govRows.length > 1 && (
                  <ul className="-mx-2 grid" aria-label="ধরন বেছে নিন">
                    {govRows.map((g) => (
                      <li key={g.good}>
                        <QuickLink scroll={false} aria-current={g === shown || undefined} href={here(unit, days, g.good)}
                          className="flex items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-muted aria-[current]:bg-muted aria-[current]:font-semibold">
                          <span className="min-w-0 wrap-anywhere">{g.name}{g.on_date !== shown.on_date && <span className="text-sm font-normal text-muted-foreground"> {dayLabel(g.on_date)}</span>}{g.fixed && <span className="text-sm font-normal text-muted-foreground"> {FIXED}</span>}</span>
                          <span className="whitespace-nowrap tabular-nums">{takaRange(g.low, g.high)}<span className="text-sm font-normal text-muted-foreground">/{g.unit_bn}</span></span>
                        </QuickLink>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">
                {gov!.failed ? "সরকারি দাম এখন আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা হবে।" : "এখানে কয়েক দিনের মধ্যে এই পণ্যের সরকারি দাম প্রকাশ হয়নি।"}
              </p>
            )}
          </PriceBox>
        )}
      </div>

      {tcb && (
        <p className="rounded-2xl bg-card px-5 py-3.5 shadow-xs border">
          <b>সরকারি তালিকায় (TCB), ঢাকা মহানগর:</b> {tcb.low === tcb.high ? taka(tcb.low) : `${taka(tcb.low)} থেকে ${taka(tcb.high)}`} প্রতি {unit}, {dateLabel(tcb.on_date)}।{" "}
          <a href={TCB} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">TCB-র পাতা</a>
        </p>
      )}

      <Panel
        title={`দামের ইতিহাস, ${where}`}
        hint={<>প্রতি {unit} টাকায়।{kindName && govRows.length > 1 && ` সরকারি দাম: ${kindName}।`}{days > 365 && govDays.length > 0 && ` সরকারি দাম আছে ${dateLabel(govDays[0].day)} থেকে।`}</>}
        action={
          <nav aria-label="কত দিনের ইতিহাস" className={SEGMENTS}>
            {ranges.map(([d, label]) => (
              <QuickLink key={d} scroll={false} aria-current={d === days || undefined} href={here(unit, d)} className={SEGMENT}>{label}</QuickLink>
            ))}
          </nav>
        }
      >
        <HistoryChart buyers={history} official={sameUnit ? govDays : []} unit={unit} />
        {!sameUnit && govDays.length > 0 && (
          <div className="mt-5 border-t pt-5">
            <h3 className="mb-1 font-semibold">সরকারি দাম, প্রতি {officialUnit}</h3>
            <HistoryChart official={govDays} unit={officialUnit} />
          </div>
        )}
      </Panel>

      <Panel title="কোন জেলায় কত">
        <DistrictCompare buyers={byDistrict} official={places} districts={districts} product={id} unit={unit} good={query.gov ? kind : undefined} current={place} />
      </Panel>

      <div className={cn("grid items-start gap-5", district && "lg:grid-cols-2")}>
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
          <RecentList rows={recent} product={product} districts={districts} today={day} />
        </Panel>
      </div>
    </div>
  );
}

function PriceBox({ title, official, action, className, children }: {
  title: string; official?: boolean; action?: React.ReactNode; className?: string; children: React.ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 text-base shadow-xs [--card-spacing:--spacing(5)]", className)}>
      <CardHeader className="min-h-9 items-center">
        <CardTitle><h2><Source official={official}>{title}</Source></h2></CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col items-start gap-3 *:[ul]:w-[calc(100%+1rem)]">{children}</CardContent>
    </Card>
  );
}

const Amount = ({ children, unit, muted }: { children: React.ReactNode; unit: string; muted?: boolean }) => (
  <p className="whitespace-nowrap">
    <strong className={cn("text-4xl leading-none font-bold tabular-nums sm:text-5xl", muted && "text-muted-foreground")}>{children}</strong>
    <span className="text-muted-foreground"> /{unit}</span>
  </p>
);
