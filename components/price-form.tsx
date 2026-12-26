"use client";

import { ChevronDownIcon, CircleCheckIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { marketsAction, submitPriceAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { type Badge, badgesOf } from "@/lib/badges";
import type { Deal } from "@/lib/deal";
import { addDays, parseNumber, taka } from "@/lib/format";
import { rememberDistrict } from "@/lib/place";
import { warmSession } from "@/lib/session";
import { useSeenBadges } from "@/lib/stored";
import type { District, Kind, Overview, Product } from "@/lib/types";
import { amountsFor, entryUnits, priceIn } from "@/lib/units";
import { useLeave } from "@/lib/use-leave";
import { useSubmit } from "@/lib/use-submit";
import { NewBadges } from "./badges";
import { CaptchaBox, ErrorNote } from "./captcha-box";
import { CategoryFilter, categoriesOf } from "./category-filter";
import { DealCard } from "./deal-card";
import { DistrictCombobox } from "./district-select";
import { ProductIcon } from "./product-icon";
import { RequestProduct } from "./request-product";
import { SearchBox, matchProducts } from "./search-box";
import { cn } from "@/lib/utils";
import { QuickLink } from "@/components/quick-link";

const DONT_KNOW = "?";
type Saved = { name: string; unit: string; paid: number; deal?: Deal; badges: Badge[] };

export function PriceForm({ products, kinds, districts, prices, today, initialProduct, initialUnit, initialKind, initialDistrict }: {
  products: Product[]; kinds: Kind[]; districts: District[]; prices: Overview[]; today: string;
  initialProduct: string | null; initialUnit: string | null; initialKind: number | null; initialDistrict: string | null;
}) {
  const [productId, setProductId] = useState(initialProduct);
  const [unitLabel, setUnitLabel] = useState(initialUnit);
  // A kind's number as text, DONT_KNOW, or empty while nothing is picked.
  const [kind, setKind] = useState(initialKind ? String(initialKind) : "");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [amount, setAmount] = useState<number | null>(1);
  const [custom, setCustom] = useState("");
  const [total, setTotal] = useState("");
  const [district, setDistrict] = useState(initialDistrict ?? "");
  const [day, setDay] = useState(today);
  const [market, setMarket] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [seen, setSeen] = useSeenBadges();
  const [markets, setMarkets] = useState<string[]>([]);
  const { box, error, setError, asked, pending, run } = useSubmit();
  const totalRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef<HTMLSelectElement>(null);
  // A page that was left stays in the document, so fixed ids could name a field of that one.
  const id = useId();
  useLeave(() => setSaved(null));

  // Offering known names keeps one market from being written five ways.
  useEffect(() => {
    if (!district) return;
    let live = true;
    marketsAction(district).then((m) => live && setMarkets(m), () => {});
    return () => { live = false; };
  }, [district]);

  const product = products.find((p) => p.id === productId);
  const choices = kinds.filter((k) => k.product_id === productId);
  const units = product ? entryUnits(product) : [];
  const sold = units.find((u) => u.label === unitLabel) ?? units[0];
  const quantity = (amount ?? parseNumber(custom)) * (sold?.per ?? 1);
  const paid = parseNumber(total);
  const unitPrice = quantity > 0 && paid > 0 ? paid / quantity : null;
  const usual = product && priceIn(prices, product.id, sold.unit)?.median;
  const odd = unitPrice && usual && (unitPrice > usual * 2 || unitPrice < usual / 2);
  const matches = matchProducts(products, query, cat);

  const choose = (next: string | null) => {
    setProductId(next); setUnitLabel(null); setKind(""); setQuery(""); setAmount(1); setCustom(""); setTotal(""); setError("");
    if (next) { warmSession(); setSaved(null); setTimeout(() => (kindRef.current ?? totalRef.current)?.focus()); }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return setError("কী কিনেছেন বেছে নিন।");
    if (choices.length && !kind) return setError("কোন ধরনের কিনেছেন বেছে নিন। জানা না থাকলে “জানি না” দিন।");
    if (!(quantity > 0)) return setError("কতটুকু কিনেছেন লিখুন।");
    if (!(paid > 0)) return setError("মোট কত টাকা দিয়েছেন লিখুন।");
    if (!district) return setError("কোন জেলায় কিনেছেন বেছে নিন।");
    run(
      () => submitPriceAction({ product: product.id, kind: choices.find((k) => String(k.id) === kind)?.id ?? null, unit: sold.unit, district, quantity, total: paid, boughtOn: day, market }),
      ({ deal, work }) => {
        rememberDistrict(district);
        choose(null);
        const have = work ? badgesOf(work) : [];
        setSaved({ name: product.name_bn, unit: sold.unit, paid: paid / quantity, deal, badges: have.filter((b) => !seen?.includes(b.id)) });
        if (work) setSeen(() => have.map((b) => b.id));
        window.scrollTo({ top: 0 });
      },
    );
  };

  const label = "mb-2 block font-semibold";
  const amounts = product ? amountsFor(sold.label, product.category_id) : [];
  const yesterday = addDays(today, -1);

  return (
    <form className={cn("grid gap-6", product && "rounded-2xl bg-card p-5 shadow-xs border sm:p-7")} onSubmit={submit} noValidate>
      {saved && (
        <div className="grid gap-3" role="status">
          {saved.deal ? <DealCard name={saved.name} deal={saved.deal} /> : (
            <p className="flex gap-3 rounded-2xl bg-secondary p-4 text-lg font-bold text-secondary-foreground"><CircleCheckIcon className="mt-0.5 size-6 shrink-0" aria-hidden />জমা হয়েছে: {saved.name}, প্রতি {saved.unit} {taka(saved.paid)}</p>
          )}
          <NewBadges badges={saved.badges} />
          <p>আর কিছু কিনেছেন? নিচ থেকে বেছে নিন। জেলা আর তারিখ আগেরটাই থাকবে। <QuickLink href="/my" className="font-semibold underline underline-offset-4">আমার মাসের খরচ দেখুন</QuickLink></p>
        </div>
      )}

      {product ? (
        <div className="flex items-center gap-4 border-b pb-5">
          <ProductIcon id={product.picture} category={product.category_id} className="size-16" />
          <p className="flex-1 text-2xl leading-tight font-bold">{product.name_bn}</p>
          <Button type="button" variant="outline" onClick={() => choose(null)}>বদলান</Button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-4">
          <SearchBox value={query} onChange={setQuery} onEnter={() => query.trim() && matches[0] && choose(matches[0].id)} />
          <CategoryFilter products={products} value={cat} onChange={setCat} />
          {categoriesOf(matches).map((c) => (
            <section key={c.id}>
              <h2 className="mb-2 text-lg font-semibold">{c.name}</h2>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {matches.filter((p) => p.category_id === c.id).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => choose(p.id)}
                      className="[content-visibility:auto] [contain-intrinsic-size:auto_8.5rem] flex size-full flex-col items-center gap-1.5 rounded-xl border bg-card p-2 pb-2.5 shadow-xs transition-shadow hover:shadow-md text-center leading-tight font-medium outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40">
                      <ProductIcon id={p.picture} category={p.category_id} className="h-18 w-full sm:h-28" />
                      <span className="my-auto">{p.name_bn}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!matches.length && <p className="py-6 text-center text-muted-foreground">“{query}” এখানে নেই। অন্য বানানে খুঁজুন, বা “সব” বেছে নিন।</p>}
          <RequestProduct suggestion={matches.length ? "" : query} />
        </div>
      )}

      {product && (
        <>
          {choices.length > 0 && (
            <div>
              <label htmlFor={`${id}kind`} className={label}>কোন ধরনের?</label>
              <div className="relative">
                <select id={`${id}kind`} ref={kindRef} value={kind} onChange={(e) => { setKind(e.target.value); setError(""); }}
                  className={cn("h-12 w-full appearance-none truncate rounded-full border border-input bg-card pr-11 pl-4 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40", !kind && "text-muted-foreground")}>
                  <option value="" disabled>ধরন বেছে নিন</option>
                  {choices.map((k) => <option key={k.id} value={k.id}>{k.name_bn}</option>)}
                  <option value={DONT_KNOW}>জানি না</option>
                </select>
                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              </div>
            </div>
          )}

          {units.length > 1 && (
            <div role="group" aria-labelledby={`${id}unit-label`}>
              <p id={`${id}unit-label`} className={label}>কী হিসাবে কিনলেন?</p>
              <ToggleGroup variant="outline" className="flex-wrap" aria-labelledby={`${id}unit-label`} value={[sold.label]}
                onValueChange={(v: string[]) => { if (v[0]) { setUnitLabel(v[0]); setAmount(1); setCustom(""); } }}>
                {units.map((u) => <ToggleGroupItem key={u.label} value={u.label}>{u.label} হিসাবে</ToggleGroupItem>)}
              </ToggleGroup>
            </div>
          )}

          <div role="group" aria-labelledby={`${id}amount-label`}>
            <p id={`${id}amount-label`} className={label}>কতটুকু কিনলেন?</p>
            <ToggleGroup variant="outline" className="flex-wrap" aria-labelledby={`${id}amount-label`}
              value={[amount === null ? "custom" : String(amount)]}
              onValueChange={(v: string[]) => v[0] && setAmount(v[0] === "custom" ? null : Number(v[0]))}>
              {amounts.map(([n, text]) => <ToggleGroupItem key={n} value={String(n)}>{text}</ToggleGroupItem>)}
              <ToggleGroupItem value="custom">অন্য পরিমাণ</ToggleGroupItem>
            </ToggleGroup>
            {amount === null && (
              <label className="mt-3 flex items-center gap-3">
                <Input inputMode="decimal" className="w-32" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="পরিমাণ" autoFocus />
                {sold.label}
              </label>
            )}
          </div>

          <div>
            <label htmlFor={`${id}total`} className={label}>মোট কত টাকা দিলেন?</label>
            <div className="relative">
              <span aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-3xl font-bold text-muted-foreground">৳</span>
              <Input id={`${id}total`} ref={totalRef} inputMode="decimal" autoComplete="off" value={total} className="h-17 pl-12 text-3xl font-bold"
                onChange={(e) => setTotal(e.target.value)} aria-describedby={`${id}per`} />
            </div>
            <p id={`${id}per`} className={odd ? "mt-2 font-semibold text-destructive" : "mt-2 text-muted-foreground"} aria-live="polite">
              {unitPrice ? `প্রতি ${sold.unit} ${taka(unitPrice)}। ` : ""}
              {usual ? `এখন সারা দেশে সাধারণত ${taka(usual)}।` : ""}
              {odd ? " অনেক তফাত, পরিমাণ আর টাকা ঠিক আছে তো?" : ""}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            <div>
              <label htmlFor={`${id}district`} className={label}>কোন জেলায়?</label>
              <DistrictCombobox id={`${id}district`} districts={districts} value={district || null} onChange={setDistrict} className="h-12 w-full" />
            </div>
            <div>
              <label htmlFor={`${id}market`} className={label}>বাজারের নাম <span className="text-sm font-normal text-muted-foreground">(না দিলেও চলবে)</span></label>
              <Input id={`${id}market`} list={`${id}markets`} autoComplete="off" maxLength={60} value={market} onChange={(e) => setMarket(e.target.value)} placeholder="যেমন কারওয়ান বাজার" />
              <datalist id={`${id}markets`}>{markets.map((m) => <option key={m} value={m} />)}</datalist>
            </div>
          </div>

          <div role="group" aria-labelledby={`${id}day-label`}>
            <p id={`${id}day-label`} className={label}>কবে কিনেছেন?</p>
            <div className="flex flex-wrap gap-2">
              <ToggleGroup variant="outline" aria-labelledby={`${id}day-label`} value={[day]} onValueChange={(v: string[]) => v[0] && setDay(v[0])}>
                <ToggleGroupItem value={today}>আজ</ToggleGroupItem>
                <ToggleGroupItem value={yesterday}>গতকাল</ToggleGroupItem>
              </ToggleGroup>
              <Input type="date" aria-label="অন্য তারিখ" className="h-11 w-auto" value={day} min={addDays(today, -30)} max={today}
                onChange={(e) => e.target.value && setDay(e.target.value)} />
            </div>
          </div>

          <CaptchaBox box={box} asked={asked} />
          <ErrorNote>{error}</ErrorNote>
          <div>
            <Button type="submit" size="lg" className="w-full" disabled={pending}>{asked ? "টিকের অপেক্ষায়…" : pending ? "জমা হচ্ছে…" : "দাম জমা দিন"}</Button>
            <p className="mt-3 text-[15px] text-muted-foreground">আপনার নাম বা নম্বর লাগবে না। দাম, জেলা, তারিখ আর বাজারের নাম সবাই দেখতে পাবে।</p>
          </div>
        </>
      )}
    </form>
  );
}
