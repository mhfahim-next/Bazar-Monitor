"use client";

import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { postAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { ProductIcon } from "@/components/product-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { type Post, type PostKind, type PostRow, FITS, arrange, captionOf, changeText, firstPicks, postRows } from "@/lib/daily-post";
import { num, takaRange } from "@/lib/format";
import { drawPost } from "@/lib/post-picture";
import type { District, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Waiting } from "./parts";
import { useData } from "./use-list";

type Lists = { products: Product[]; districts: District[]; site: string };

export function DailyPost({ districts, ...rest }: Lists) {
  const [place, setPlace] = useState("");
  const [kind, setKind] = useState<PostKind>("moves");
  const { data, error } = useData(useCallback(() => postAction(place || null), [place]));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <ToggleGroup aria-label="কোন ছবি" className="rounded-xl border bg-card p-1" value={[kind]} onValueChange={(v: string[]) => v[0] && setKind(v[0] as PostKind)}>
          <ToggleGroupItem value="moves">বাড়ল আর কমল</ToggleGroupItem><ToggleGroupItem value="staples">নিত্যপণ্যের দাম</ToggleGroupItem>
        </ToggleGroup>
        <select aria-label="কোন জায়গার" className="h-12 rounded-xl border border-input bg-card px-3" value={place} onChange={(e) => setPlace(e.target.value)}>
          <option value="">সারা দেশ</option>
          {districts.map((d) => <option key={d.id} value={d.id}>{d.name_bn}</option>)}
        </select>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {/* After another place is chosen, the old one's prices are still here until the new ones arrive. */}
      {data?.place === place ? <Maker key={`${kind} ${place}`} kind={kind} placeName={districts.find((d) => d.id === place)?.name_bn ?? "সারা দেশ"} {...data} {...rest} /> : !error && <Waiting rows={2} />}
    </div>
  );
}

function Maker({ kind, place, placeName, prices, doubted, products, site }: Omit<Lists, "districts"> & {
  kind: PostKind; place: string; placeName: string; prices: Parameters<typeof postRows>[2]; doubted: string[];
}) {
  const rows = useMemo(() => postRows(kind, products, prices), [kind, products, prices]);
  const [picked, setPicked] = useState(() => firstPicks(kind, rows, doubted));
  const post = useMemo((): Post => {
    const chosen = arrange(kind, rows.filter((r) => picked.includes(r.product.id)));
    return { kind, place: placeName, rows: chosen, day: chosen.map((r) => r.price.on_date).sort().at(-1) ?? "" };
  }, [kind, placeName, rows, picked]);
  if (!rows.length) return <p className="rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">{prices.length ? "এখানে গত সপ্তাহের চেয়ে কোনো দাম বদলায়নি।" : "এখানে কয়েক দিনের মধ্যে সরকারি দাম প্রকাশ হয়নি।"}</p>;
  const toggle = (id: string) => setPicked((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_1.1fr]">
      <Picture post={post} site={site} place={place} />
      <Panel title="কোনগুলো থাকবে" hint={`সবচেয়ে বেশি ${num(FITS)}টা। এখন আছে ${num(picked.length)}টা।`}>
        <ul className="-mx-2 grid max-h-[44rem] gap-0.5 overflow-y-auto">
          {rows.map((r) => (
            <Choice key={r.product.id} row={r} on={picked.includes(r.product.id)} full={picked.length >= FITS} doubted={doubted.includes(r.product.id)} onChange={() => toggle(r.product.id)} />
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Choice({ row: { product: p, price, pct }, on, full, doubted, onChange }: { row: PostRow; on: boolean; full: boolean; doubted: boolean; onChange: () => void }) {
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-muted has-disabled:cursor-default has-disabled:opacity-50">
        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={on} disabled={!on && full} onChange={onChange} />
        <ProductIcon id={p.picture} category={p.category_id} className="size-9 rounded-lg" />
        <span className="min-w-0 flex-1 wrap-anywhere">{p.name_bn}{doubted && <span className="block text-sm text-rise">রিভিউতে আছে, দামটা ভুল হতে পারে</span>}</span>
        <span className="text-right whitespace-nowrap tabular-nums">{takaRange(price.low, price.high)}<span className="text-sm text-muted-foreground">/{price.unit_bn}</span>
          {pct && <span className={cn("block text-sm", pct > 0 ? "text-rise" : "text-fall")}>{changeText(pct)}</span>}
        </span>
      </label>
    </li>
  );
}

function Picture({ post, site, place }: { post: Post; site: string; place: string }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const caption = captionOf(post, `${site}/${place && `?district=${place}`}`);
  useEffect(() => {
    if (!post.rows.length) return;
    let live = true, made = "";
    drawPost(post, new URL(site).host).then((blob) => {
      if (!live) return;
      made = URL.createObjectURL(blob);
      setImage(made); setFailed(false);
    }).catch((e) => { console.error("daily picture", e); if (live) setFailed(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [post, site]);
  const copy = () => navigator.clipboard.writeText(caption).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => {});
  if (!post.rows.length) return <p className="rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">অন্তত একটা পণ্যে টিক দিন।</p>;
  return (
    <div className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      {failed ? <ErrorNote>ছবি বানানো যায়নি। পাতাটা আবার খুলুন।</ErrorNote> : image
        // eslint-disable-next-line @next/next/no-img-element -- made for this person only, nothing to optimise
        ? <img src={image} alt={caption} width={1080} height={1350} className="mx-auto h-auto w-full max-w-md rounded-xl" />
        : <Skeleton className="mx-auto aspect-[4/5] w-full max-w-md rounded-xl" />}
      <div className="flex flex-wrap gap-2">
        <a href={image || undefined} download={`bazar-monitor-${post.day}-${post.kind}.png`} aria-disabled={!image} className={buttonVariants({ className: "flex-1 aria-disabled:pointer-events-none aria-disabled:opacity-50" })}><DownloadIcon aria-hidden />ছবি নামান</a>
        <Button variant="outline" className="flex-1" onClick={copy}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}<span aria-live="polite">{copied ? "কপি হয়েছে" : "লেখা কপি করুন"}</span></Button>
      </div>
      <p className="rounded-xl bg-muted/60 p-3 text-[15px] whitespace-pre-line wrap-anywhere">{caption}</p>
    </div>
  );
}
