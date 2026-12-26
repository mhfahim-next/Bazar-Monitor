"use client";

import { ClockIcon, LogOutIcon, PauseIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import icon from "@/app/icon.svg";
import { type Answer, meAction } from "@/app/volunteer/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/velora/theme-toggle";
import { signOut } from "@/lib/account";
import { VOLUNTEER_COOKIE, isDemo } from "@/lib/config";
import { dhakaToday } from "@/lib/format";
import type { District, Overview, Product, Volunteer } from "@/lib/types";
import { Join, NewPassword, SignIn } from "./join";
import { Markets } from "./markets";
import { Sheet } from "./sheet";

export type Lists = { products: Product[]; districts: District[]; prices: Overview[]; today: string };
export const OFFLINE = "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।";

/** A phone can keep this page open overnight, so the day is looked at again whenever it is brought back. */
function useToday(first: string) {
  const [today, setToday] = useState(first);
  useEffect(() => {
    const look = () => setToday(dhakaToday());
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  return today;
}

/** The market in the address, so the phone's back button goes from a sheet to the list of markets. */
function useOpenMarket() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const read = () => setOpen(Number(new URLSearchParams(location.search).get("market")) || null);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const go = (id: number | null) => {
    window.history.pushState(null, "", id ? `?market=${id}` : location.pathname);
    setOpen(id);
    window.scrollTo({ top: 0 });
  };
  return [open, go] as const;
}

/** Everything a volunteer sees: signing in, waiting to be let in, the markets, and the sheet of one market. */
export function VolunteerPanel({ products, districts, prices, today: first }: Lists) {
  const [state, setState] = useState<"checking" | "out" | "in">("checking");
  const [me, setMe] = useState<Volunteer | null>(null);
  const [error, setError] = useState("");
  const [open, go] = useOpenMarket();
  const today = useToday(first);
  const lists = { products, districts, prices, today };

  /** Takes in an answer about this volunteer. True when there was no problem. */
  const take = useCallback((res: Answer<Volunteer | null>) => {
    setError(res.signedOut ? "" : res.error ?? "");
    if (res.signedOut) { setState("out"); return false; }
    if (res.error !== undefined) return false;
    setMe(res.data ?? null); setState("in");
    return true;
  }, []);
  const check = useCallback(async () => take(await meAction().catch(() => ({ error: OFFLINE }))), [take]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set after the server has answered
  useEffect(() => { if (!open) check(); }, [check, open]);

  const lost = () => setState("out");
  const leave = async () => { await signOut(VOLUNTEER_COOKIE); setMe(null); setState("out"); };
  const market = me?.markets.find((m) => m.id === open);

  if (state === "in" && me?.status === "active" && !me.new_password && market) return (
    <Sheet key={market.id} {...lists} market={market} onBack={() => go(null)} onLost={lost} />
  );
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2.5 px-4">
          <Image src={icon} alt="" width={34} height={34} unoptimized />
          <p className="min-w-0 flex-1 leading-tight font-bold">বাজার মনিটর<span className="block truncate text-sm font-normal text-muted-foreground">{me ? me.name : "ভলান্টিয়ার প্যানেল"}</span></p>
          <ThemeToggle className="border-0 bg-transparent" />
          {state === "in" && !isDemo && <Button variant="ghost" size="icon" aria-label="বের হন" title="বের হন" className="text-muted-foreground" onClick={leave}><LogOutIcon className="size-5" aria-hidden /></Button>}
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-2xl gap-5 px-4 pt-6 pb-16">
        {state === "checking" ? (error
          ? <><ErrorNote>{error}</ErrorNote><Button variant="outline" onClick={check}>আবার চেষ্টা করুন</Button></>
          : <p className="py-16 text-center text-muted-foreground" role="status">দেখা হচ্ছে…</p>)
          : state === "out" ? <SignIn districts={districts} onDone={check} onAnswer={take} />
          : !me ? <Join districts={districts} onAnswer={take} />
          : me.new_password ? <NewPassword onAnswer={take} />
          : me.status === "active" ? <Markets me={me} districts={districts} today={today} onOpen={go} onAnswer={take} />
          : (
            <section className="grid justify-items-center gap-3 rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">
              <span className="grid size-16 place-items-center rounded-full bg-secondary text-primary">{me.status === "waiting" ? <ClockIcon className="size-8" aria-hidden /> : <PauseIcon className="size-8" aria-hidden />}</span>
              <h1 className="text-2xl font-bold">{me.status === "waiting" ? "অনুমোদনের অপেক্ষায়" : "অ্যাকাউন্টটা বন্ধ আছে"}</h1>
              <p className="max-w-[42ch] text-muted-foreground">{me.status === "waiting"
                ? `ধন্যবাদ, ${me.name}। আপনার নাম পৌঁছে গেছে। অনুমোদন হলে এই পাতাতেই বাজার বেছে দাম লিখতে পারবেন।`
                : "আপনি এখন দাম লিখতে পারবেন না। ভুল মনে হলে যিনি লিংক দিয়েছেন তাঁর সঙ্গে কথা বলুন।"}</p>
              <ErrorNote>{error}</ErrorNote>
              <Button variant="outline" className="mt-2" onClick={check}>আবার দেখুন</Button>
            </section>
          )}
      </main>
    </>
  );
}
