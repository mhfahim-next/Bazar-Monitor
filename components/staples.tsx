import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FIXED, dayLabel, dayNumber, num, takaRange } from "@/lib/format";
import { today } from "@/lib/cache";
import { govHistory } from "@/lib/gov";
import type { GovPrice, Product } from "@/lib/types";
import { Change } from "./change";
import { ProductIcon } from "./product-icon";
import { Sparkline } from "./sparkline";
import { QuickLink } from "@/components/quick-link";

// What nearly every household buys, most telling first. The first four with an official price here are shown.
const WANTED = ["mota-chal", "peyaj", "dim", "soyabin-tel", "alu", "broiler", "kacha-morich", "goru"];
const COUNT = 4;
const GRID = "-mx-4 -my-2 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0";

type Staple = { price: GovPrice; product: Product };

export const pickStaples = (products: Product[], prices: GovPrice[]): Staple[] =>
  WANTED.flatMap((id) => {
    const price = prices.find((g) => g.product_id === id), product = products.find((p) => p.id === id);
    return price && product ? [{ price, product }] : [];
  }).slice(0, COUNT);

/** Official prices of a few staples with their last thirty days. */
export async function Staples({ picked, district }: { picked: Staple[]; district: string | null }) {
  const [day, ...histories] = await Promise.all([today(), ...picked.map(({ price }) => govHistory(district, price.good, 30))]);
  return (
    <section aria-label="নিত্যপণ্যের সরকারি দাম" className={GRID}>
      {picked.map(({ price: g, product: p }, i) => {
        const days = histories[i], first = days[0], last = days.at(-1);
        return (
          <Card key={p.id} className="relative w-64 shrink-0 snap-start gap-2 bg-card/90 px-4 text-base shadow-lg shadow-primary/5 backdrop-blur-sm transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10 sm:w-auto">
            <div className="flex items-center gap-2.5">
              <ProductIcon id={p.picture} category={p.category_id} className="size-9 rounded-lg" />
              <QuickLink href={`/product/${p.id}?district=${district ?? "all"}`} className="min-w-0 truncate font-medium after:absolute after:inset-0">{p.name_bn}</QuickLink>
            </div>
            <p className="whitespace-nowrap">
              <span className="text-2xl font-bold tabular-nums">{takaRange(g.low, g.high)}</span>
              <span className="text-sm text-muted-foreground">/{g.unit_bn}{g.fixed && `, ${FIXED}`}</span>
            </p>
            <div className="mt-auto">
              {days.length > 2 && <Sparkline data={days} />}
              <p className="flex min-h-6 items-center gap-1.5 text-sm text-muted-foreground">
                {first && last && first !== last
                  ? <><Change now={last.low + last.high} before={first.low + first.high} />গত {num(dayNumber(day) - dayNumber(first.day))} দিনে</>
                  : dayLabel(g.on_date)}
              </p>
            </div>
          </Card>
        );
      })}
    </section>
  );
}

export const StaplesLoading = () => (
  <div className={GRID}>{Array.from({ length: COUNT }, (_, i) => <Skeleton key={i} className="h-44 w-64 shrink-0 rounded-2xl sm:w-auto" />)}</div>
);
