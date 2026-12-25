import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { relativeDay, taka } from "@/lib/format";
import type { District, Product, RecentReport } from "@/lib/types";
import { FlagButton } from "./flag-button";
import { ProductIcon } from "./product-icon";
import { placeOf } from "./recent-list";
import { QuickLink } from "@/components/quick-link";

/** The newest buyers' prices in one row, so that the list below has the whole width. */
export function RecentCarousel({ rows, products, districts, today }: {
  rows: RecentReport[]; products: Product[]; districts: District[]; today: string;
}) {
  if (!rows.length) return null;
  return (
    <Carousel opts={{ align: "start", slidesToScroll: "auto" }} aria-label="সবশেষ দেওয়া দাম">
      <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">সবশেষ দেওয়া দাম</h2>
        <div className="flex gap-2 max-sm:hidden">
          <CarouselPrevious aria-label="আগের দামগুলো" size="icon-lg" className="static my-0 bg-card" />
          <CarouselNext aria-label="পরের দামগুলো" size="icon-lg" className="static my-0 bg-card" />
        </div>
      </div>
      <CarouselContent className="-ml-3 pb-1">
        {rows.map((r) => {
          const p = products.find((x) => x.id === r.product_id);
          const place = placeOf(r, districts);
          return (
            <CarouselItem key={r.id} className="basis-[17.5rem] pl-3 lg:basis-1/4">
              <div className="flex h-full items-center gap-3 rounded-2xl border bg-card p-3 shadow-xs transition-colors hover:border-primary/30">
                {p && <ProductIcon id={p.picture} category={p.category_id} className="size-11 rounded-lg" />}
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <QuickLink href={`/product/${r.product_id}?unit=${r.unit_bn}`} className="truncate font-semibold hover:underline">{p?.name_bn}</QuickLink>
                    <p className="whitespace-nowrap"><b className="tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></p>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm text-muted-foreground" title={place}>{relativeDay(r.bought_on, today)}, {place}</p>
                    <span className="shrink-0"><FlagButton id={r.id} what={`${p?.name_bn}, ${place}, ${taka(r.unit_price)}/${r.unit_bn}`} /></span>
                  </div>
                </div>
              </div>
            </CarouselItem>
          );
        })}
      </CarouselContent>
    </Carousel>
  );
}
