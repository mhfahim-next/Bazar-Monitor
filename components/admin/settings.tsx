"use client";

import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import { type BackupKind, backupAction, rangesAction, setRangesAction, storageAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toCsv } from "@/lib/csv";
import { bnDigits, num } from "@/lib/format";
import { RANGES } from "@/lib/history";
import type { Storage } from "@/lib/types";
import { useAdmin } from "./admin-context";
import { Waiting } from "./parts";
import { SiteSwitch } from "./site-switch";
import { useData } from "./use-list";

const OFFLINE = "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।";
const MB = 1024 * 1024;
/** What Supabase's free plan allows. Beyond it the database takes no new prices. */
const LIMIT = 500 * MB;

export function Settings() {
  const { data: storage, error } = useData<Storage>(storageAction);
  return (
    <div className="grid gap-4 sm:gap-5">
      <SiteSwitch />
      <Ranges />
      {storage ? <><Room storage={storage} /><Backup storage={storage} /></> : error ? <ErrorNote>{error}</ErrorNote> : <Waiting rows={2} />}
    </div>
  );
}

function Ranges() {
  const { lost } = useAdmin();
  const { data: shown, setData: setShown, error, setError } = useData<number[]>(rangesAction);
  const [saving, setSaving] = useState(false);
  const change = async (values: string[]) => {
    const next = values.map(Number).sort((a, b) => a - b);
    if (!next.length) return setError("অন্তত একটা বোতাম চালু রাখতে হবে।");
    const before = shown;
    setShown(next); setError(""); setSaving(true);
    const res = await setRangesAction(next).catch(() => ({ error: OFFLINE, signedOut: false }));
    setSaving(false);
    if (res.signedOut) lost();
    if (res.error) { setShown(before); setError(res.error); }
  };
  return (
    <Panel title="দামের ইতিহাসের বোতাম" hint="পণ্যের পাতায় চার্টের উপরে কোনগুলো থাকবে। চাপ দিলেই চালু বা বন্ধ হয়।">
      <div className="grid gap-3">
        <ToggleGroup multiple aria-label="কোন বোতামগুলো থাকবে" variant="outline" spacing={2} className="flex-wrap" disabled={!shown || saving}
          value={(shown ?? []).map(String)} onValueChange={change}>
          {RANGES.map(([days, label]) => (
            <ToggleGroupItem key={days} value={String(days)}
              className="h-11 rounded-full px-4 text-base font-medium text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{label}</ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Panel>
  );
}

const PARTS = [
  { key: "gov", label: "সরকারি দাম", color: "bg-chart-2" },
  { key: "prices", label: "ক্রেতাদের দাম", color: "bg-chart-1" },
  { key: "visits", label: "ভিজিটরের হিসাব", color: "bg-primary" },
  { key: "other", label: "বাকি সব", color: "bg-muted-foreground" },
] as const;

const size = (bytes: number) => `${num(bytes / MB, bytes < 10 * MB ? 1 : 0)} এমবি`;

/** How much of the free room is used, and by what. */
function Room({ storage: s }: { storage: Storage }) {
  const used = (s.total / LIMIT) * 100;
  const sizes = { gov: s.gov, prices: s.prices, visits: s.visits, other: Math.max(0, s.total - s.gov - s.prices - s.visits) };
  return (
    <Panel title="ডাটাবেজ কতটা ভরেছে" hint="Supabase-এর ফ্রি প্ল্যানের সীমা ৫০০ এমবি।">
      <p className="flex flex-wrap items-baseline gap-x-3"><strong className="text-4xl leading-tight font-bold tabular-nums">{num(used, used < 10 ? 1 : 0)}%</strong>
        <span className="text-muted-foreground">৫০০ এমবির মধ্যে {size(s.total)}</span></p>
      <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        {PARTS.map(({ key, color }) => <span key={key} className={color} style={{ width: `${(sizes[key] / Math.max(LIMIT, s.total)) * 100}%` }} />)}
      </div>
      <dl className="mt-4 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
        {PARTS.map(({ key, label, color }) => (
          <div key={key} className="flex items-center gap-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${color}`} aria-hidden /><dt className="flex-1">{label}</dt><dd className="font-semibold tabular-nums">{size(sizes[key])}</dd>
          </div>
        ))}
      </dl>
      {used >= 80 && <div className="mt-4"><ErrorNote>জায়গা প্রায় শেষ। পুরো ভরে গেলে নতুন দাম জমা হবে না।</ErrorNote></div>}
    </Panel>
  );
}

const KINDS = [
  { kind: "gov", years: "gov_years", label: "সরকারি দাম", file: "sorkari-dam" },
  { kind: "prices", years: "price_years", label: "ক্রেতাদের দাম", file: "kretader-dam" },
] as const;

/** Saves one year of prices as a file on this computer. Nothing is removed from the database. */
function Backup({ storage }: { storage: Storage }) {
  const { lost } = useAdmin();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const save = async (kind: BackupKind, year: number, label: string, file: string) => {
    setBusy(`${kind}${year}`); setError(""); setNote("আনা হচ্ছে…");
    const rows: Record<string, unknown>[] = [];
    let after: string | null = null, problem = "";
    do {
      const res: Awaited<ReturnType<typeof backupAction>> | null = await backupAction(kind, year, after).catch(() => null);
      if (res?.signedOut) lost();
      if (!res?.data) { problem = res?.error ?? OFFLINE; break; }
      rows.push(...res.data.rows);
      after = res.data.next;
      setNote(`${num(rows.length)}টি সারি আনা হয়েছে…`);
    } while (after);
    setBusy("");
    // Half a copy is worse than none, so it is not saved.
    if (problem) { setNote(""); setError(`ব্যাকআপ হয়নি। ${problem}`); return; }
    // The mark in front tells Excel that the letters are Bangla.
    const url = URL.createObjectURL(new Blob(["\ufeff", toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${file}-${year}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setNote(`${label} ${bnDigits(year)}: ${num(rows.length)}টি সারি নামানো হয়েছে।`);
  };

  return (
    <Panel title="পুরোনো দামের ব্যাকআপ" hint="সাল ধরে CSV ফাইল নামে, Excel বা Google Sheets-এ খোলা যায়। ডাটাবেজ থেকে কিছু মোছে না।">
      <div className="grid gap-4">
        {KINDS.map(({ kind, years, label, file }) => (
          <div key={kind} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h3 className="w-32 font-semibold">{label}</h3>
            {storage[years].length ? storage[years].map((year) => (
              <Button key={year} variant="outline" size="sm" disabled={!!busy} onClick={() => save(kind, year, label, file)} aria-label={`${label}, ${bnDigits(year)} সালের ব্যাকআপ নামান`}>
                <DownloadIcon aria-hidden />{busy === `${kind}${year}` ? "আনা হচ্ছে…" : bnDigits(year)}
              </Button>
            )) : <p className="text-muted-foreground">এখনো কিছু জমা নেই।</p>}
          </div>
        ))}
        <p role="status" className="text-muted-foreground empty:hidden">{note}</p>
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Panel>
  );
}
