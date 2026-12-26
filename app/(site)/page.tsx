import { ArrowUpRightIcon, ListChecksIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CostStrip, CostStripLoading } from "@/components/cost-strip";
import { DistrictSelect } from "@/components/district-select";
import { Loading } from "@/components/loading";
import { Produce } from "@/components/produce";
import { PriceBoard } from "@/components/price-board";
import { QuickLink } from "@/components/quick-link";
import { RecentCarousel } from "@/components/recent-carousel";
import { Source } from "@/components/source-dot";
import { Staples, StaplesLoading, pickStaples } from "@/components/staples";
import { buttonVariants } from "@/components/ui/button";
import { Backdrop } from "@/components/velora/backdrop";
import { BorderBeam } from "@/components/velora/border-beam";
import { GradientText } from "@/components/velora/gradient-text";
import { ShimmerLink } from "@/components/velora/shimmer-link";
import { today } from "@/lib/cache";
import { currentDistrict, listDistricts, listProducts, priceOverview, recentReports } from "@/lib/db";
import { dayLabel, num } from "@/lib/format";
import { GOV_PAGE, govPrices } from "@/lib/gov";
import { summarise } from "@/lib/gov-prices";
import { SITE_URL } from "@/lib/hosts";
import { cn } from "@/lib/utils";

/** Each district's list is a page of its own for search engines. */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const district = await currentDistrict((await searchParams).district);
  if (!district) return { alternates: { canonical: "/" } };
  return {
    title: `${district.name_bn} জেলার আজকের বাজারদর`,
    description: `${district.name_bn} জেলায় (${district.name_en}) আজ চাল, ডাল, পেঁয়াজ, সবজি, মাছ, মাংস আর ডিমের দাম কত। গত সপ্তাহের চেয়ে কোনটা বাড়ল, কোনটা কমল।`,
    alternates: { canonical: `/?district=${district.id}` },
  };
}

// The name search engines show above the address.
const SITE = JSON.stringify({
  "@context": "https://schema.org", "@type": "WebSite", name: "বাজার মনিটর", alternateName: ["Bazar Monitor", "Bazar Monitor BD"], url: `${SITE_URL}/`, inLanguage: "bn",
});

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE }} />
      <Suspense fallback={<Loading />}><Home searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Home({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const district = await currentDistrict((await searchParams).district);
  const id = district?.id ?? null;
  const [districts, products, prices, recent, gov, day] = await Promise.all([
    listDistricts(), listProducts(), priceOverview(id), recentReports(null, id, 12), govPrices(id), today(),
  ]);
  const official = summarise(gov?.prices ?? [], new Map(products.map((p) => [p.id, p.unit_bn])), gov?.before);
  const newest = official.map((o) => o.on_date).sort().at(-1);
  const total = prices.reduce((n, p) => n + p.reports, 0);
  const staples = pickStaples(products, gov?.prices ?? []);
  return (
    <div className="grid grid-cols-1 gap-10 sm:gap-20">
      <section className={cn("relative isolate grid grid-cols-1 items-center gap-8", staples.length > 0 && "max-sm:pb-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-8")}>
        <Produce set="phoneTop" className="sm:hidden" />
        {staples.length > 0 && <Produce set="tablet" className="max-md:hidden lg:hidden" />}
        <Produce set={staples.length ? "text" : "sides"} className="max-lg:hidden" />
        <div className={cn("grid justify-items-start gap-5 sm:gap-6", !staples.length && "sm:justify-items-center sm:text-center")}>
          {gov && (newest ? (
            <a href={GOV_PAGE} target="_blank" rel="noreferrer" className="group inline-flex max-w-full items-center gap-2 rounded-full border bg-background/70 py-1 pr-3 pl-1 text-sm backdrop-blur transition-colors hover:border-primary/40">
              <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-secondary-foreground"><Source official>সরকারি দাম</Source></span>
              <span className="truncate">{dayLabel(newest)}, কৃষি বিপণন অধিদপ্তর</span>
              <ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </a>
          ) : (
            <p className="rounded-full border bg-background/70 px-3 py-1 text-sm backdrop-blur">
              <Source official>{gov.failed ? "সরকারি দাম এখন আনা যায়নি, কিছুক্ষণ পর আবার চেষ্টা হবে" : "সরকারি দাম: এই জেলায় কয়েক দিন প্রকাশ হয়নি"}</Source>
            </p>
          ))}
          <h1 className="text-[2.4rem] leading-[1.15] font-bold text-balance sm:text-6xl xl:text-[4.25rem]">
            আজ বাজারে <GradientText>কোন জিনিসের</GradientText> কত দাম
          </h1>
          <p className="max-w-[46ch] text-lg text-pretty text-muted-foreground sm:text-xl">
            বাজারে যাওয়ার আগেই {district ? `${district.name_bn} জেলার` : "সারা দেশের"} দর দেখে নিন। দাম জানান সাধারণ ক্রেতারা{gov && ", পাশে থাকে সরকারি দামও"}।
          </p>
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <DistrictSelect districts={districts} value={id} />
            <ShimmerLink className="h-11" href={`/add${district ? `?district=${district.id}` : ""}`}><PlusIcon aria-hidden />দাম দিন</ShimmerLink>
          </div>
          <Source className="text-muted-foreground">
            {total ? `ক্রেতাদের দাম: গত ৭ দিনে দেওয়া ${num(total)}টির মাঝামাঝি` : "ক্রেতাদের দাম: গত ৭ দিনে আসেনি, প্রথমটা আপনিই দিন"}
          </Source>
        </div>
        {staples.length > 0 && (
          <div className="relative isolate min-w-0">
            <Produce set="phoneBottom" className="sm:hidden" />
            <Produce set="cards" className="max-lg:hidden" />
            <Suspense key={id} fallback={<StaplesLoading />}><Staples picked={staples} district={id} /></Suspense>
          </div>
        )}
      </section>
      {gov && <Suspense key={`cost ${id}`} fallback={<CostStripLoading />}><CostStrip district={id} /></Suspense>}
      {recent.length > 0 && <RecentCarousel key={id} rows={recent} products={products} districts={districts} today={day} />}
      <PriceBoard products={products} prices={prices} official={official} district={id} />
      <section className="relative isolate overflow-hidden rounded-3xl border bg-card px-6 py-12 text-center sm:py-20">
        <Backdrop className="-z-10" />
        <BorderBeam />
        <h2 className="text-3xl leading-tight font-bold text-balance sm:text-5xl">আজ কী কিনলেন?</h2>
        <p className="mx-auto mt-3 mb-7 max-w-[44ch] text-lg text-pretty text-muted-foreground">দামটা লিখে দিন, অন্যরা বাজারে যাওয়ার আগেই জানতে পারবেন। নাম বা ফোন নম্বর লাগে না।</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ShimmerLink href="/add"><PlusIcon aria-hidden />দাম দিন</ShimmerLink>
          <QuickLink href="/list" className={buttonVariants({ variant: "outline", className: "h-12 bg-background/70 px-6 text-lg backdrop-blur" })}><ListChecksIcon aria-hidden />ফর্দ বানান</QuickLink>
        </div>
      </section>
    </div>
  );
}
