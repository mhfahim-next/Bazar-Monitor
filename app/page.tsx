import { Suspense } from "react";
import { DistrictSelect } from "@/components/district-select";
import { Loading } from "@/components/loading";
import { Panel } from "@/components/panel";
import { PriceBoard } from "@/components/price-board";
import { RecentList } from "@/components/recent-list";
import { currentDistrict, listDistricts, listProducts, priceOverview, recentReports } from "@/lib/db";
import { dayLabel, dhakaToday, num } from "@/lib/format";
import { GOV_PAGE, govPrices } from "@/lib/gov";
import { summarise } from "@/lib/gov-prices";

export default function Page({ searchParams }: PageProps<"/">) {
  return <Suspense fallback={<Loading />}><Home searchParams={searchParams} /></Suspense>;
}

async function Home({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const district = await currentDistrict((await searchParams).district);
  const id = district?.id ?? null;
  const [districts, products, prices, recent, gov] = await Promise.all([
    listDistricts(), listProducts(), priceOverview(id), recentReports(null, id, 10), govPrices(id),
  ]);
  const official = summarise(gov?.prices ?? [], new Map(products.map((p) => [p.id, p.unit_bn])));
  const newest = official.map((o) => o.on_date).sort().at(-1);
  const total = prices.reduce((n, p) => n + p.reports, 0);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">আজকের বাজারদর</h1>
          <p className="mt-1 max-w-[60ch] text-muted-foreground">
            {total
              ? `গত ৭ দিনে ক্রেতাদের দেওয়া ${num(total)}টি দামের মাঝামাঝি দর, পাশে আগের ৭ দিনের তুলনা।`
              : "গত ৭ দিনে এখানে নতুন দাম আসেনি। বাজার থেকে ফিরে আপনিই প্রথম দামটা দিন।"}
          </p>
          {gov && (
            <p className="mt-1 max-w-[60ch] text-[15px] text-muted-foreground">
              {newest ? (
                <>
                  “সরকারি” লেখা দাম{district ? "" : " সারা দেশের গড়,"} কৃষি বিপণন অধিদপ্তরের, {dayLabel(newest)}।{" "}
                  <a href={GOV_PAGE} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">উৎস দেখুন</a>
                </>
              ) : gov.failed ? "সরকারি দাম এখন আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা হবে।" : "এই জেলায় কয়েক দিন ধরে সরকারি দাম প্রকাশ হয়নি।"}
            </p>
          )}
        </div>
        <DistrictSelect districts={districts} value={id} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
        <PriceBoard products={products} prices={prices} official={official} district={id} />
        <Panel title="সবশেষ দেওয়া দাম"><RecentList rows={recent} products={products} districts={districts} today={dhakaToday()} /></Panel>
      </div>
    </>
  );
}
