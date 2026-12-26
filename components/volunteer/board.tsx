"use client";

import { useEffect, useState } from "react";
import { type Answer, boardAction, showNameAction } from "@/app/volunteer/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Certificate } from "@/components/certificate";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { monthLabel, num } from "@/lib/format";
import type { District, Volunteer, VolunteerBoard, VolunteerRank } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NEED, earned } from "@/lib/volunteer-work";
import { OFFLINE } from "./panel";

/** What this volunteer did, their certificates, and who else is at work. */
export function Board({ me, districts }: { me: Volunteer; districts: District[] }) {
  const [board, setBoard] = useState<VolunteerBoard | null>(null);
  const [which, setWhich] = useState<"now" | "last">("now");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    // Without an answer the rest of the page works as it did, so nothing is said.
    boardAction().then((res) => { if (live && res.data) setBoard(res.data); }, () => {});
    return () => { live = false; };
  }, []);
  if (!board) return null;

  const mine = board.mine.find((m) => m.month === board.month), done = board.mine.filter((m) => earned(m, board.month));
  const rows = board[which], days = mine?.days ?? 0, prices = mine?.prices ?? 0;
  const show = async (on: boolean) => {
    setBusy(true); setError("");
    const res: Answer<VolunteerBoard> = await showNameAction(on).catch(() => ({ error: OFFLINE }));
    if (res.data) setBoard(res.data); else setError(res.error ?? "");
    setBusy(false);
  };

  return (
    <>
      <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs">
        <h2 className="text-lg font-bold">আপনার কাজ, {monthLabel(board.month)}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Goal value={prices} need={NEED.prices} label="টি দাম" />
          <Goal value={days} need={NEED.days} label="দিন" />
        </div>
        <p className="text-muted-foreground">{days >= NEED.days && prices >= NEED.prices
          ? "এ মাসের কৃতজ্ঞতাপত্র আপনার পাওনা হয়ে গেছে। মাস শেষ হলে এখানেই পাবেন।"
          : `মাসে অন্তত ${num(NEED.days)} দিন আর ${num(NEED.prices)}টি দাম দিলে মাস শেষে একটা কৃতজ্ঞতাপত্র পাবেন।`}</p>
        {done.length > 0 && <div className="flex flex-wrap gap-2">{done.map((m) => <Certificate key={m.month} name={me.name} work={m} />)}</div>}
      </section>

      <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">কে কত দাম দিলেন</h2>
          <ToggleGroup aria-label="মাস" variant="outline" size="sm" value={[which]} onValueChange={(v: string[]) => v[0] && setWhich(v[0] as "now" | "last")}>
            <ToggleGroupItem value="now">এ মাস</ToggleGroupItem><ToggleGroupItem value="last">গত মাস</ToggleGroupItem>
          </ToggleGroup>
        </div>
        {rows.length ? <ol className="divide-y">{rows.map((r, i) => <Rank key={i} row={r} place={districts.find((d) => d.id === r.district_id)?.name_bn ?? ""} />)}</ol>
          : <p className="text-muted-foreground">{which === "now" ? "এ মাসে এখনো কেউ দাম দেননি। প্রথমটা আপনিই দিন।" : "গত মাসে কেউ দাম দেননি।"}</p>}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/60 p-3.5">
          <input type="checkbox" checked={board.show_name} disabled={busy} onChange={(e) => show(e.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" />
          <span><b className="font-semibold">তালিকায় আমার নাম দেখান</b><span className="block text-sm text-muted-foreground">শুধু অন্য ভলান্টিয়াররা দেখবেন। বন্ধ থাকলে নামের জায়গায় “একজন ভলান্টিয়ার” লেখা থাকে।</span></span>
        </label>
        <ErrorNote>{error}</ErrorNote>
      </section>
    </>
  );
}

function Goal({ value, need, label }: { value: number; need: number; label: string }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3.5">
      <p><b className="text-3xl leading-tight font-bold tabular-nums">{num(value)}</b> {label}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-border" aria-hidden><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (value / need) * 100)}%` }} /></div>
    </div>
  );
}

function Rank({ row: r, place }: { row: VolunteerRank; place: string }) {
  return (
    <li className={cn("flex items-center gap-3 py-2.5", r.me && "-mx-2.5 rounded-xl bg-secondary px-2.5")}>
      <span className="w-7 shrink-0 text-center text-lg font-bold text-primary tabular-nums">{num(r.place)}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block font-semibold wrap-anywhere">{r.name ?? "একজন ভলান্টিয়ার"}{r.me && " (আপনি)"}</span>
        <span className="text-sm text-muted-foreground">{place}</span>
      </span>
      <span className="shrink-0 text-right leading-tight"><b className="font-semibold tabular-nums">{num(r.prices)}টি দাম</b><span className="block text-sm text-muted-foreground">{num(r.days)} দিনে</span></span>
    </li>
  );
}
