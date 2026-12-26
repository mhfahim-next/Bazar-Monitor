"use client";

import { EyeIcon, SparklesIcon, UserRoundPenIcon, UsersIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { trafficAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num } from "@/lib/format";
import type { District, Product, Traffic, TrafficKind, TrafficRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DayChart, HourChart } from "./day-chart";
import { cityName, countryName, DEVICES } from "./origin";
import { AdminHeader, Stat, Stats, Waiting } from "./parts";
import { useData } from "./use-list";

const PERIODS = [[7, "৭ দিন"], [30, "৩০ দিন"], [90, "৯০ দিন"]] as const;
const PAGES: Record<string, string> = { "/": "হোম (বাজারদর)", "/list": "ফর্দ", "/cost": "মাসের খরচ", "/add": "দাম দিন", "/my": "আমার দাম", "/about": "আমাদের সম্পর্কে", "/contact": "যোগাযোগ" };

export function Visitors({ products, districts }: { products: Product[]; districts: District[] }) {
  const [days, setDays] = useState(30);
  const { data: t, error, loading } = useData<Traffic>(useCallback(() => trafficAction(days), [days]));
  const names: Partial<Record<TrafficKind, (name: string) => string>> = {
    paths: (p) => PAGES[p] ?? products.find((x) => `/product/${x.id}` === p)?.name_bn ?? p,
    sources: (s) => s || "সরাসরি বা অ্যাপ থেকে",
    devices: (d) => DEVICES[d] ?? d,
    divisions: (d) => `${d} বিভাগ`,
    cities: (c) => cityName(c, districts),
    countries: (c) => c ? countryName(c) : "জানা যায়নি",
    chosen: (id) => id ? districts.find((d) => d.id === id)?.name_bn ?? id : "বেছে নেননি, সারা দেশ",
  };
  const list = (kind: TrafficKind, empty?: string) => <Ranking rows={t?.top[kind] ?? []} total={t?.visitors ?? 0} nameOf={names[kind]} empty={empty} />;
  const place = "এখনো জায়গা জানা যায়নি।";
  const before = (old: number) => old ? `আগের ${PERIODS.find(([n]) => n === days)![1]}: ${num(old)}` : undefined;

  return (
    <>
      <AdminHeader title="ভিজিটর" action={
        <ToggleGroup aria-label="কত দিনের" className="rounded-xl border bg-card p-1" value={[String(days)]} onValueChange={(v: string[]) => v[0] && setDays(Number(v[0]))}>
          {PERIODS.map(([n, name]) => <ToggleGroupItem key={n} value={String(n)}>{name}</ToggleGroupItem>)}
        </ToggleGroup>
      }>
        {t && <p className="flex items-center gap-2"><span className={cn("size-2.5 rounded-full", t.now ? "bg-primary" : "bg-border")} aria-hidden />{t.now ? `এই মুহূর্তে ${num(t.now)} জন সাইটে আছেন` : "এই মুহূর্তে কেউ সাইটে নেই"}</p>}
      </AdminHeader>
      <ErrorNote>{error}</ErrorNote>
      {!t ? !error && <Waiting /> : (
        <div className={cn("grid gap-4 transition-opacity sm:gap-5", loading && "opacity-60")} aria-busy={loading}>
          <Stats>
            <Stat label="ভিজিটর" value={t.visitors} note={before(t.before.visitors)} icon={UsersIcon} />
            <Stat label="পাতা দেখা" value={t.views} note={before(t.before.views)} icon={EyeIcon} />
            <Stat label="নতুন ভিজিটর" value={t.newcomers} note={t.visitors ? `বাকি ${num(t.visitors - t.newcomers)} জন আগেও এসেছেন` : undefined} icon={SparklesIcon} />
            <Stat label="দাম দিয়েছেন" value={t.senders} note={`মোট ${num(t.reports)}টি দাম`} icon={UserRoundPenIcon} />
          </Stats>
          <Panel title="রোজকার ভিজিটর"><DayChart days={t.days} of="visitors" /></Panel>
          <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
            <Panel title="কোন পাতা দেখছেন">{list("paths")}</Panel>
            <Panel title="কোথা থেকে এসেছেন" hint="যে সাইটের লিংকে চেপে এসেছেন">{list("sources")}</Panel>
            <Panel title="কোন এলাকার মানুষ" hint="ইন্টারনেট সংযোগ থেকে আন্দাজ করা। মোবাইল ডেটায় অনেক সময় ঢাকা দেখায়।">
              <Tabs tabs={[["divisions", "বিভাগ"], ["cities", "শহর"], ["countries", "দেশ"]]} show={(k) => list(k, place)} />
            </Panel>
            <Panel title="কোন জেলার দাম দেখছেন" hint="সাইটে যে জেলা বেছে নিয়েছেন">{list("chosen")}</Panel>
            <Panel title="কী দিয়ে দেখছেন"><Tabs tabs={[["devices", "ডিভাইস"], ["browsers", "ব্রাউজার"], ["systems", "সিস্টেম"]]} show={(k) => list(k)} /></Panel>
            <Panel title="দিনের কোন সময়ে" hint="কোন ঘণ্টায় কত পাতা দেখা হয়"><HourChart hours={t.hours} /></Panel>
          </div>
        </div>
      )}
    </>
  );
}

function Tabs({ tabs, show }: { tabs: [TrafficKind, string][]; show: (kind: TrafficKind) => React.ReactNode }) {
  const [kind, setKind] = useState(tabs[0][0]);
  return (
    <div className="grid gap-3">
      <ToggleGroup aria-label="কী অনুযায়ী" className="rounded-xl bg-muted p-1" value={[kind]} onValueChange={(v: string[]) => v[0] && setKind(v[0] as TrafficKind)}>
        {tabs.map(([id, name]) => <ToggleGroupItem key={id} value={id}>{name}</ToggleGroupItem>)}
      </ToggleGroup>
      {show(kind)}
    </div>
  );
}

/** Each bar is a share of all visitors. One person can be in several rows. */
function Ranking({ rows, total, nameOf = (n) => n, empty }: { rows: TrafficRow[]; total: number; nameOf?: (name: string) => string; empty?: string }) {
  // With a text of its own, a list that holds only "not known" counts as empty.
  if (!rows.length || (empty && !rows.some((r) => r.name))) return <p className="py-8 text-center text-muted-foreground">{empty ?? "এখনো কোনো তথ্য নেই।"}</p>;
  return (
    <ol className="grid gap-2.5">
      {rows.map((r) => (
        <li key={r.name} title={`${num(r.visitors)} জন, ${num(r.views)}টি পাতা`} className="grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-baseline gap-x-3 gap-y-1">
          <span className="truncate font-medium">{nameOf(r.name)}</span>
          <span className="text-right tabular-nums">{num(r.visitors)} জন</span>
          <span className="text-right text-sm text-muted-foreground tabular-nums">{num(total && (r.visitors / total) * 100)}%</span>
          <span className="col-span-3 h-1.5 overflow-hidden rounded-r bg-muted"><span className="block h-full rounded-r bg-primary" style={{ width: `${total && (r.visitors / total) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  );
}
