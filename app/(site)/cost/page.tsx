import type { Metadata } from "next";
import { Suspense } from "react";
import { DistrictSelect } from "@/components/district-select";
import { Household } from "@/components/household";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { currentDistrict, listDistricts, listProducts } from "@/lib/db";
import { monthLabel, num, taka } from "@/lib/format";
import { GOV_PAGE, householdCost } from "@/lib/gov";
import { BASKET, FAMILY, SIZES, sumUp } from "@/lib/household";

/** The usual one when the address asks for a size that is not offered. */
const sizeOf = (people: unknown) => SIZES.find((n) => String(n) === people) ?? FAMILY;

export async function generateMetadata({ searchParams }: PageProps<"/cost">): Promise<Metadata> {
  const query = await searchParams;
  const district = await currentDistrict(query.district), cost = await householdCost(district?.id ?? null);
  const where = district?.name_bn ?? "সারা দেশ", people = sizeOf(query.people);
  const title = `মাসের বাজার খরচ, ${where}`;
  const description = cost
    ? `${where}: ${num(people)} জনের সংসারে ${monthLabel(cost.months.at(-1)!)} মাসে চাল, ডাল, তেল, সবজি, মাছ, মুরগি আর ডিমে লাগছে প্রায় ${taka(sumUp(cost, people).now)}। কোন জিনিস খরচ বাড়াল দেখুন।`
    : "চাল, ডাল, তেল, সবজি, মাছ আর ডিমে সংসারের মাসে কত খরচ।";
  return {
    title, description, alternates: { canonical: `/cost${district ? `?district=${district.id}` : ""}` },
    // Setting openGraph here drops the picture from app/opengraph-image.png, so it is named again.
    openGraph: { title, description, images: "/opengraph-image.png" },
  };
}

export default function Page({ searchParams }: PageProps<"/cost">) {
  return <Suspense fallback={<Loading />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/cost">, "searchParams">) {
  const query = await searchParams;
  const [district, districts, products] = await Promise.all([currentDistrict(query.district), listDistricts(), listProducts()]);
  const id = district?.id ?? null, cost = await householdCost(id);
  return (
    <>
      <PageHeader title="মাসের বাজার খরচ" action={<DistrictSelect districts={districts} value={id} />}>
        একই ফর্দের জিনিস কিনতে কোন মাসে কত লাগে, সরকারি খুচরা দাম ধরে।
      </PageHeader>
      {cost ? (
        <Household key={id} cost={cost} place={{ id, name: district?.name_bn ?? "সারা দেশ" }} people={sizeOf(query.people)}
          products={products.filter((p) => BASKET.some((n) => n.product === p.id))} />
      ) : <p className="rounded-2xl border bg-card px-5 py-10 text-center text-muted-foreground">হিসাব করার মতো সরকারি দাম এখনো আসেনি।</p>}
      <p className="mt-6 text-muted-foreground">
        সূত্র: <a href={GOV_PAGE} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">কৃষি বিপণন অধিদপ্তর</a>।{cost?.fixed && " লেখার ভুল ছিল এমন কিছু দাম সংশোধন করে হিসাব করা।"}
        প্রতি মাসের দাম হলো ওই মাসের দিনগুলোর মাঝামাঝি দাম। কোন জিনিস কতটুকু লাগে সেটা আমাদের ধরে নেওয়া, নিজের মতো বদলে নিন। বাসাভাড়া, গ্যাস, ফল আর বাইরের খাবার এতে নেই।
      </p>
    </>
  );
}
