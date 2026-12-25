import type { Metadata } from "next";
import { Suspense } from "react";
import { Basket, SharedBasket } from "@/components/basket";
import { DistrictSelect } from "@/components/district-select";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { currentDistrict, listDistricts, listProducts } from "@/lib/db";
import { num, takaRange } from "@/lib/format";
import { priceBook } from "@/lib/price-book";
import { decodeList, encodeList, listRows, listTotal } from "@/lib/shopping-list";
import { quantityLabel } from "@/lib/units";

/** A shared list shows its own goods and picture on Facebook, WhatsApp and the like. */
export async function generateMetadata({ searchParams }: PageProps<"/list">): Promise<Metadata> {
  const { f, district: wanted } = await searchParams;
  const products = await listProducts();
  const items = decodeList(f, products);
  if (!items.length) return { title: "বাজারের ফর্দ" };
  const district = await currentDistrict(wanted);
  const rows = listRows(items, products, await priceBook(products, district?.id ?? null));
  const { low, high, unknown } = listTotal(rows);
  const title = `বাজারের ফর্দ: ${num(rows.length)}টি পণ্য${unknown < rows.length ? `, আনুমানিক ${takaRange(low, high)}` : ""}`;
  const description = rows.map(({ item, product }) => `${product.name_bn} ${quantityLabel(item.qty, item.unit)}`).join(", ");
  const image = { url: `/list/picture?f=${encodeList(items, products)}&district=${district?.id ?? "all"}`, width: 1200, height: 630, alt: title };
  return {
    title, description, robots: { index: false },
    openGraph: { title, description, images: image }, twitter: { card: "summary_large_image", title, description, images: image },
  };
}

export default function Page({ searchParams }: PageProps<"/list">) {
  return <Suspense fallback={<Loading />}><List searchParams={searchParams} /></Suspense>;
}

async function List({ searchParams }: Pick<PageProps<"/list">, "searchParams">) {
  const query = await searchParams;
  const [district, districts, products] = await Promise.all([currentDistrict(query.district), listDistricts(), listProducts()]);
  const id = district?.id ?? null;
  const book = await priceBook(products, id);
  const shared = decodeList(query.f, products);
  const place = { id, name: district?.name_bn ?? "সারা দেশ" };
  return (
    <>
      <PageHeader title={shared.length ? "আপনাকে পাঠানো ফর্দ" : "বাজারের ফর্দ"} action={<DistrictSelect districts={districts} value={id} />}>
        {shared.length ? "নিজের ফর্দে নিলে কমাতে, বাড়াতে আর কেনা হলে টিক দিতে পারবেন।" : "কী কী কিনবেন বেছে নিন, কত লাগবে দেখুন, বাজারে গিয়ে টিক দিন।"}
      </PageHeader>
      {shared.length
        ? <SharedBasket products={products} book={book} place={place} items={shared} />
        : <Basket products={products} book={book} place={place} />}
    </>
  );
}
