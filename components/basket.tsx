"use client";

import { CheckIcon, ListPlusIcon, MinusIcon, PlusIcon, Share2Icon, ShoppingBasketIcon, Undo2Icon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { FIXED, num, takaRange } from "@/lib/format";
import { type ListItem, type ListRow, MAX_ITEMS, type PriceBook, encodeList, listRows, listTotal, priceKey } from "@/lib/shopping-list";
import { type BasketItem, useBasket, useFavourites } from "@/lib/stored";
import type { Product } from "@/lib/types";
import { useLeave } from "@/lib/use-leave";
import { quantityLabel, stepsFor } from "@/lib/units";
import { cn } from "@/lib/utils";
import { ProductIcon } from "./product-icon";
import { SearchBox, matchProducts } from "./search-box";
import { SharePreview } from "./share-button";
import { Source } from "./source-dot";
import { QuickLink } from "@/components/quick-link";

type Place = { id: string | null; name: string };
type Props = { products: Product[]; book: PriceBook; place: Place };

const CARD = "rounded-2xl bg-card shadow-xs border";
/** Offered to those who have no favourites yet. */
const USUAL = ["alu", "peyaj", "mota-chal", "dim", "soyabin-tel", "moshur-dal", "kacha-morich", "broiler", "roshun", "ada", "lobon", "chini"];

const totalOf = (rows: ListRow[]) => {
  const { low, high, unknown } = listTotal(rows);
  return rows.length === unknown ? "–" : takaRange(low, high);
};

export function Basket({ products, book, place }: Props) {
  const [stored, setItems] = useBasket();
  const [favourites] = useFavourites();
  const [query, setQuery] = useState("");
  const [undo, setUndo] = useState<BasketItem[] | null>(null);
  // Null only until the page is running in the browser. The rest of the page does not wait for it.
  const items = stored ?? [];

  const isDone = (id: string) => !!items.find((i) => i.id === id)?.done;
  const all = listRows(items, products, book);
  const left = all.filter((r) => !isDone(r.product.id)), bought = all.filter((r) => isDone(r.product.id));
  const isIn = (p: Product) => items.some((i) => i.id === p.id);
  const full = items.length >= MAX_ITEMS;
  const found = query.trim()
    ? matchProducts(products, query, "all").slice(0, 8)
    : [...new Set([...favourites ?? [], ...USUAL])].flatMap((id) => products.find((p) => p.id === id && !isIn(p)) ?? []).slice(0, 8);

  // Start in the unit that has a price, so the total is complete more often.
  const add = (p: Product) => {
    if (full) return;
    const unit = p.units.find((u) => book[priceKey(p.id, u)]) ?? p.unit_bn;
    setItems((old) => old.some((i) => i.id === p.id) ? old : [...old, { id: p.id, unit, qty: p.category_id === "mosla" && unit === "কেজি" && p.id !== "peyaj" ? 0.25 : 1 }]);
    setQuery("");
    setUndo(null);
  };
  const change = (id: string, next: Partial<BasketItem>) => setItems((old) => old.map((i) => i.id === id ? { ...i, ...next } : i));
  const remove = (gone: (i: BasketItem) => boolean) => { setUndo(items); setItems((old) => old.filter((i) => !gone(i))); };

  return (
    <div className={cn("grid items-start gap-5", all.length > 0 && "lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6")}>
      <div className="grid min-w-0 gap-5">
        <section aria-label="পণ্য যোগ করুন" className={cn(CARD, "grid gap-3 p-4")}>
          <SearchBox value={query} onChange={setQuery} onEnter={() => query.trim() && found[0] && add(found[0])} />
          {found.length > 0 && (
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {found.map((p) => (
                <li key={p.id} className="shrink-0">
                  <button type="button" disabled={isIn(p) || full} onClick={() => add(p)}
                    className="flex h-11 items-center gap-2 rounded-full border bg-card pr-3 pl-1.5 font-medium outline-none transition-colors hover:border-primary hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60">
                    <ProductIcon id={p.picture} category={p.category_id} className="size-8 rounded-full" />
                    {p.name_bn}{isIn(p) ? <CheckIcon className="size-4 text-primary" aria-label="ফর্দে আছে" /> : <PlusIcon className="size-4 text-primary" aria-label="যোগ করুন" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.trim() && !found.length && <p className="text-muted-foreground">“{query}” পাওয়া যায়নি। অন্য বানানে খুঁজুন।</p>}
          {full && <p className="text-muted-foreground">এক ফর্দে সর্বোচ্চ {num(MAX_ITEMS)}টি পণ্য রাখা যায়।</p>}
        </section>

        {undo && (
          <p className="flex items-center justify-between gap-3 rounded-xl bg-muted py-1.5 pr-1.5 pl-4" role="status">
            ফর্দ থেকে সরানো হয়েছে।
            <Button type="button" variant="ghost" size="sm" className="text-primary" onClick={() => { setItems(() => undo); setUndo(null); }}><Undo2Icon aria-hidden />ফিরিয়ে আনুন</Button>
          </p>
        )}

        {!stored ? <Skeleton role="status" aria-label="ফর্দ আনা হচ্ছে" className="h-72 rounded-2xl" /> : all.length > 0 ? (
          <section aria-label="ফর্দ" className={cn(CARD, "overflow-hidden")}>
            <div className="flex min-h-14 items-center justify-between gap-3 border-b px-4 py-2">
              <h2 className="text-lg font-semibold">
                {bought.length ? `${num(bought.length)}/${num(all.length)}টি কেনা হয়েছে` : `${num(all.length)}টি পণ্য`}
              </h2>
              <Button type="button" variant="ghost" size="sm" className="-mr-2 text-muted-foreground" onClick={() => remove(bought.length ? (i) => !!i.done : () => true)}>
                {bought.length ? "কেনাগুলো সরান" : "সব মুছুন"}
              </Button>
            </div>
            <div className="h-1 bg-muted" aria-hidden><div className="h-full bg-primary transition-[width]" style={{ width: `${(bought.length / all.length) * 100}%` }} /></div>
            <ul className="divide-y">
              {[...left, ...bought].map((r) => (
                <Row key={r.product.id} row={r} done={isDone(r.product.id)} onChange={(next) => change(r.product.id, next)} onRemove={() => remove((i) => i.id === r.product.id)} />
              ))}
            </ul>
          </section>
        ) : (
          <div className={cn(CARD, "grid justify-items-center gap-2 px-6 py-12 text-center")}>
            <span className="mb-2 grid size-16 place-items-center rounded-full bg-secondary text-primary"><ShoppingBasketIcon className="size-8" aria-hidden /></span>
            <p className="text-xl font-semibold">ফর্দ এখনো খালি</p>
            <p className="max-w-[40ch] text-muted-foreground">উপরে নাম লিখুন বা ছবিতে চাপুন। কত খরচ হবে নিজেই যোগ হয়ে যাবে।</p>
          </div>
        )}
      </div>

      {all.length > 0 && (
        <Summary rows={all} left={bought.length ? left : null}>
          <ShareList items={all.map((r) => r.item)} rows={all} products={products} place={place} />
        </Summary>
      )}
    </div>
  );
}

function Row({ row: { item, product: p, price }, done, onChange, onRemove }: {
  row: ListRow; done: boolean; onChange: (next: Partial<BasketItem>) => void; onRemove: () => void;
}) {
  const steps = stepsFor(item.unit, p.category_id);
  const less = steps.findLast((s) => s < item.qty), more = steps.find((s) => s > item.qty);
  const step = "grid size-10 place-items-center rounded-full outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-35";
  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 p-3 transition-colors sm:px-4", done && "bg-muted/60")}>
      <button type="button" role="checkbox" aria-checked={done} aria-label={`${p.name_bn} কেনা হয়েছে`} onClick={() => onChange({ done: !done })}
        className="group -m-2 grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        <span className="grid size-6.5 place-items-center rounded-full border-2 border-input text-transparent transition-colors group-hover:border-primary group-aria-checked:border-primary group-aria-checked:bg-primary group-aria-checked:text-primary-foreground">
          <CheckIcon className="size-4" strokeWidth={3} aria-hidden />
        </span>
      </button>
      <ProductIcon id={p.picture} category={p.category_id} className={cn("size-12", done && "opacity-50")} />
      <div className={cn("min-w-28 flex-1", done && "text-muted-foreground")}>
        <p className={cn("text-[17px] leading-tight font-semibold", done && "line-through")}>{p.name_bn}</p>
        <RowPrice price={price} unit={item.unit} />
      </div>
      <div className="flex items-center gap-2 max-sm:order-1 max-sm:w-[calc(100%-3rem)] max-sm:pl-8">
        <div className="flex items-center rounded-full bg-muted p-0.5">
          <button type="button" className={step} disabled={less === undefined} aria-label={`${p.name_bn} কমান`} onClick={() => onChange({ qty: less })}><MinusIcon className="size-4" aria-hidden /></button>
          <span className="min-w-16 text-center text-[15px] sm:min-w-18 font-semibold tabular-nums" aria-live="polite">{quantityLabel(item.qty, item.unit)}</span>
          <button type="button" className={step} disabled={more === undefined} aria-label={`${p.name_bn} বাড়ান`} onClick={() => onChange({ qty: more })}><PlusIcon className="size-4" aria-hidden /></button>
        </div>
        {p.units.length > 1 && (
          <select aria-label={`${p.name_bn} কী হিসাবে`} value={item.unit} onChange={(e) => onChange({ unit: e.target.value, qty: 1 })}
            className="h-11 min-w-0 rounded-full border bg-card px-2 text-[15px] sm:px-3">
            {p.units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        )}
      </div>
      <b className={cn("text-right text-lg whitespace-nowrap tabular-nums sm:min-w-24", done && "text-muted-foreground")}>{costOf({ item, product: p, price })}</b>
      <Button type="button" variant="ghost" size="icon" className="-mr-2 size-9 max-sm:order-2" aria-label={`${p.name_bn} বাদ দিন`} onClick={onRemove}>
        <XIcon className="size-4.5 text-muted-foreground" aria-hidden />
      </Button>
    </li>
  );
}

const costOf = ({ item, price }: ListRow) => price ? takaRange(price.low * item.qty, price.high * item.qty) : "–";

const RowPrice = ({ price, unit }: { price: ListRow["price"]; unit: string }) => price
  ? <Source official={price.official} className="text-sm text-muted-foreground"><span>{takaRange(price.low, price.high)}/{unit}{price.country && ", সারা দেশের"}{price.fixed && `, ${FIXED}`}</span></Source>
  : <p className="text-sm text-muted-foreground">দাম জানা নেই</p>;

/** On a phone it stays just above the menu, on a computer beside the list. */
function Summary({ rows, left, shared, children }: { rows: ListRow[]; left: ListRow[] | null; shared?: boolean; children: React.ReactNode }) {
  const { unknown } = listTotal(rows);
  const kinds = new Set(rows.map((r) => r.price?.official));
  return (
    <aside aria-label="মোট খরচ" className="sticky bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-10 flex items-center justify-between gap-x-4 gap-y-5 rounded-3xl bg-brand p-4 text-white shadow-xl shadow-brand/25 sm:bottom-4 lg:top-22 lg:bottom-auto lg:grid lg:p-6">
      <div className="min-w-0" role="status">
        <p className="font-medium opacity-90 max-lg:text-sm">{left ? "আরও লাগবে আনুমানিক" : "আনুমানিক মোট"}</p>
        <p className="text-2xl leading-tight font-extrabold whitespace-nowrap tabular-nums lg:mt-1 lg:text-4xl">{left ? (left.length ? totalOf(left) : "সব কেনা শেষ") : totalOf(rows)}</p>
        {left && <p className="mt-1 text-sm opacity-90">পুরো ফর্দ {totalOf(rows)}</p>}
        {unknown > 0 && <p className="mt-1 text-sm opacity-90">{num(unknown)}টির দাম জানা নেই, ধরা হয়নি।</p>}
      </div>
      {children}
      <div className="grid gap-1 border-t border-white/20 pt-4 text-sm opacity-90 max-lg:hidden">
        {kinds.has(false) && <p>কমলা দাগ: ক্রেতাদের দেওয়া দাম</p>}
        {kinds.has(true) && <p>নীল দাগ: সরকারি দাম, সবচেয়ে কম থেকে সবচেয়ে বেশি</p>}
        {!shared && <p>ফর্দ শুধু এই ডিভাইসে থাকে, শেয়ার করলে তবেই অন্যরা দেখেন।</p>}
      </div>
    </aside>
  );
}

const linkTo = (items: ListItem[], products: Product[], place: Place) => `f=${encodeList(items, products)}&district=${place.id ?? "all"}`;

function ShareList({ items, rows, products, place }: { items: ListItem[]; rows: ListRow[]; products: Product[]; place: Place }) {
  const [open, setOpen] = useState(false);
  const query = linkTo(items, products, place);
  useLeave(() => setOpen(false));
  const make = useCallback(async () => {
    const res = await fetch(`/list/picture?${query}&tall`);
    if (!res.ok) throw new Error(`picture: ${res.status}`);
    return res.blob();
  }, [query]);
  const text = [`বাজারের ফর্দ, ${place.name}`, ...rows.map(({ item, product }, i) => `${num(i + 1)}. ${product.name_bn}, ${quantityLabel(item.qty, item.unit)}`), `আনুমানিক মোট ${totalOf(rows)}`].join("\n");
  return (
    <>
      <Button type="button" variant="secondary" size="lg" className="shrink-0 bg-white text-brand hover:bg-white/90 max-sm:h-11 max-sm:px-4 max-sm:text-base" onClick={() => setOpen(true)}><Share2Icon aria-hidden />শেয়ার</Button>
      <Dialog title="ফর্দটা শেয়ার করুন" open={open} onOpenChange={setOpen}>
        {open && <SharePreview make={make} text={text} path={`/list?${query}`} file="bazarer-fordo.png" />}
      </Dialog>
    </>
  );
}

/** A list that came in a link. Nothing on this device changes until the button is pressed. */
export function SharedBasket({ products, book, place, items }: Props & { items: ListItem[] }) {
  const router = useRouter();
  const [mine, setMine] = useBasket();
  const rows = listRows(items, products, book);
  const own = `/list?district=${place.id ?? "all"}`;
  const take = () => {
    setMine((old) => [...old.filter((o) => !items.some((i) => i.id === o.id)), ...items].slice(-MAX_ITEMS));
    router.push(own);
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
      <section aria-label="পাঠানো ফর্দ" className={cn(CARD, "overflow-hidden")}>
        <div className="flex min-h-14 items-center justify-between gap-3 border-b px-4 py-2">
          <h2 className="text-lg font-semibold">{num(rows.length)}টি পণ্য</h2>
          <QuickLink href={own} className={buttonVariants({ variant: "ghost", size: "sm", className: "-mr-2 text-muted-foreground" })}>নিজের ফর্দ দেখুন</QuickLink>
        </div>
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.product.id} className="flex items-center gap-3 p-3 sm:px-4">
              <ProductIcon id={r.product.picture} category={r.product.category_id} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] leading-tight font-semibold">{r.product.name_bn} <span className="font-medium text-muted-foreground">{quantityLabel(r.item.qty, r.item.unit)}</span></p>
                <RowPrice price={r.price} unit={r.item.unit} />
              </div>
              <b className="text-lg whitespace-nowrap tabular-nums">{costOf(r)}</b>
            </li>
          ))}
        </ul>
      </section>
      <Summary rows={rows} left={null} shared>
        <Button type="button" variant="secondary" size="lg" className="shrink-0 bg-white text-brand hover:bg-white/90 max-sm:h-11 max-sm:px-4 max-sm:text-base" disabled={!mine} onClick={take}>
          <ListPlusIcon aria-hidden />{mine?.length ? "আমার ফর্দে যোগ করুন" : "আমার ফর্দে নিন"}
        </Button>
      </Summary>
    </div>
  );
}
