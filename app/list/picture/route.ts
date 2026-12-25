import type { NextRequest } from "next/server";
import { listDistricts, listProducts } from "@/lib/db";
import { dayLabel, dhakaToday } from "@/lib/format";
import { tallPicture, widePicture } from "@/lib/list-picture";
import { priceBook } from "@/lib/price-book";
import { decodeList, listRows } from "@/lib/shopping-list";

/** The picture of a shared list. Everything on it comes from our own names and prices, only the ids and amounts from the link. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  const items = decodeList(query.get("f"), products);
  if (!items.length) return new Response(null, { status: 404 });
  const district = districts.find((d) => d.id === query.get("district")) ?? null;
  const rows = listRows(items, products, await priceBook(products, district?.id ?? null));
  const draw = query.has("tall") ? tallPicture : widePicture;
  const file = await draw({ rows, place: district?.name_bn ?? "সারা দেশ", day: dayLabel(dhakaToday()) });
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=600, s-maxage=3600" },
  });
}
