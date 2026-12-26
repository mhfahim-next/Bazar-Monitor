"use client";

import { BellIcon, CheckIcon, CopyIcon, KeyRoundIcon } from "lucide-react";
import { useState } from "react";
import { noticeAction, resetVolunteerAction, setNoticeAction, setVolunteerAction, tryNoticeAction, volunteersAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Certificate } from "@/components/certificate";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { num, relativeDay } from "@/lib/format";
import type { AdminVolunteer, District, Notice } from "@/lib/types";
import { earned } from "@/lib/volunteer-work";
import { Waiting } from "./parts";
import { useAdmin } from "./admin-context";
import { useData, useList } from "./use-list";

const GROUPS = [["waiting", "অনুমোদনের অপেক্ষায়"], ["active", "কাজ করছেন"], ["stopped", "বন্ধ"]] as const;

export function Volunteers({ districts, today, link }: { districts: District[]; today: string; link: string }) {
  const { rows, setRows, error, run } = useList<AdminVolunteer>(volunteersAction);
  const placeOf = (id: string) => districts.find((d) => d.id === id)?.name_bn;
  const set = async (v: AdminVolunteer, status: "active" | "stopped") => {
    if (await run(setVolunteerAction(v.user_id, status))) setRows((all) => all!.map((x) => (x.user_id === v.user_id ? { ...x, status } : x)));
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <Waiting />;
  const month = today.slice(0, 7), active = rows.filter((v) => v.status === "active");
  const places = [...Map.groupBy(active, (v) => v.district_id)].map(([id, all]) => ({ id, people: all.length, week: all.reduce((n, v) => n + v.week, 0) })).sort((a, b) => b.people - a.people || b.week - a.week);
  return (
    <div className="grid gap-6">
      <div className="grid gap-3"><Invite own={link} /><PhoneNotice /></div>
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl border bg-card px-6 py-10 text-center shadow-xs">এখনো কেউ যোগ দেননি। উপরের লিংকটা পাঠান।</p>}
      {places.length > 0 && (
        <section className="grid gap-2.5">
          <h2 className="text-lg font-bold">কোন জেলায় কতজন</h2>
          <ul className="flex flex-wrap gap-2">
            {places.map((p) => <li key={p.id} className="rounded-full border bg-card px-4 py-1.5"><b className="font-semibold">{placeOf(p.id)}</b> <span className="text-muted-foreground">{num(p.people)} জন, ৭ দিনে {num(p.week)}টি দাম</span></li>)}
          </ul>
        </section>
      )}
      {GROUPS.map(([status, title]) => {
        const group = rows.filter((v) => v.status === status);
        return group.length > 0 && (
          <section key={status} className="grid gap-2.5">
            <h2 className="text-lg font-bold">{title} <span className="font-normal text-muted-foreground">({num(group.length)})</span></h2>
            <ul className="grid gap-2.5">
              {group.map((v) => (
                <li key={v.user_id} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border bg-card p-4 shadow-xs">
                  <div className="min-w-56 flex-1 wrap-anywhere">
                    <p className="text-lg leading-tight font-semibold">{v.name}</p>
                    <p className="text-muted-foreground">{placeOf(v.district_id)} · {v.contact}</p>
                    <p className="text-sm text-muted-foreground">
                      {v.markets.length ? v.markets.map((m) => m.district_id === v.district_id ? m.name : `${m.name} (${placeOf(m.district_id)})`).join(", ") : `যোগ দিয়েছেন ${relativeDay(v.joined_on, today)}`}
                    </p>
                  </div>
                  {status !== "waiting" && (
                    <p className="text-sm text-muted-foreground"><b className="text-xl text-foreground tabular-nums">{num(v.week)}</b>টি দাম ৭ দিনে<br />
                      মোট {num(v.total)}{v.hidden > 0 && `, বাদ ${num(v.hidden)}`}{v.last_on && `, শেষ ${relativeDay(v.last_on, today)}`}
                      {v.work.filter((w) => w.month === month).map((w) => <span key={w.month} className="block">এ মাসে {num(w.prices)}টি, {num(w.days)} দিনে</span>)}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {v.work.filter((w) => earned(w, month)).map((w) => <Certificate key={w.month} name={v.name} work={w} />)}
                    <NewPassword volunteer={v} />
                    {status !== "active" && <Button size="sm" onClick={() => set(v, "active")}>{status === "waiting" ? "অনুমোদন দিন" : "আবার চালু করুন"}</Button>}
                    {status !== "stopped" && <Button size="sm" variant="outline" onClick={() => set(v, "stopped")}>{status === "waiting" ? "নেব না" : "বন্ধ করুন"}</Button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** For somebody who forgot theirs. The password is shown once, to be sent to them. */
function NewPassword({ volunteer: v }: { volunteer: AdminVolunteer }) {
  const { lost } = useAdmin();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const reset = async () => {
    setAsking(false); setBusy(true); setError(""); setCopied(false);
    const res = await resetVolunteerAction(v.user_id).catch(() => ({ data: undefined, error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", signedOut: false }));
    setBusy(false);
    if (res.signedOut) lost();
    else if (res.data) setMade(res.data);
    else setError(res.error ?? "");
  };
  const words = made && `বাজার মনিটরে লগইন করুন\nইমেইল: ${made.email}\nপাসওয়ার্ড: ${made.password}\nঢোকার পর নিজের একটা পাসওয়ার্ড দিন।`;
  return (
    <>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsking(true)}><KeyRoundIcon aria-hidden />নতুন পাসওয়ার্ড</Button>
      {error && <div className="w-full"><ErrorNote>{error}</ErrorNote></div>}
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{v.name}-কে নতুন পাসওয়ার্ড দেবেন?</AlertDialogTitle>
            <AlertDialogDescription>আগের পাসওয়ার্ড আর কাজ করবে না, সব ফোন থেকে বের হয়ে যাবেন। তিনি নিজে চেয়েছেন কি না নিশ্চিত হয়ে নিন।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>থাক</AlertDialogCancel><AlertDialogAction onClick={reset}>নতুন পাসওয়ার্ড দিন</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog title="নতুন পাসওয়ার্ড তৈরি" open={!!made} onOpenChange={(open) => !open && setMade(null)}>
        <p className="text-muted-foreground">এটা শুধু এখনই দেখা যাবে। কপি করে {v.name}-কে পাঠান: {v.contact}</p>
        <p className="rounded-xl bg-muted p-3 whitespace-pre-line wrap-anywhere">{words}</p>
        <Button onClick={() => navigator.clipboard.writeText(words!).then(() => setCopied(true), () => {})}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}{copied ? "কপি হয়েছে" : "কপি করুন"}</Button>
      </Dialog>
    </>
  );
}

/** Turns on a word to the admin's phone when somebody new waits. */
function PhoneNotice() {
  const { lost } = useAdmin();
  const { data, setData, error, setError, loading } = useData<Notice | null>(noticeAction);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const run = async <T,>(work: Promise<{ data?: T; error?: string; signedOut?: boolean }>) => {
    setBusy(true); setSent(false);
    const res = await work.catch(() => ({ data: undefined, error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", signedOut: false }));
    setBusy(false);
    if (res.signedOut) lost();
    setError(res.error ?? "");
    return res;
  };
  const turn = async (on: boolean) => { const res = await run(setNoticeAction(on)); if (!res.error) setData(res.data ?? null); };
  const tryIt = async () => {
    const res = await run(tryNoticeAction());
    if (res.error) return;
    if (res.data) setError(`খবর পাঠানো যায়নি: ${res.data}`); else setSent(true);
  };
  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <BellIcon className="size-5 text-primary" aria-hidden />
        <div className="min-w-56 flex-1"><h2 className="font-bold">নতুন আবেদনের খবর ফোনে</h2><p className="text-sm text-muted-foreground">কেউ যোগ দিতে চাইলে ৫ মিনিটের মধ্যে আপনার ফোনে জানানো হবে।</p></div>
        {!data ? <Button size="sm" disabled={busy || loading || !!error} onClick={() => turn(true)}>চালু করুন</Button> : (
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={tryIt}>পরীক্ষা করুন</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => turn(false)}>বন্ধ করুন</Button>
          </div>
        )}
      </div>
      {data && (
        <ol className="grid list-decimal gap-1.5 rounded-xl bg-muted/60 p-3 pl-8">
          <li>ফোনে <b>ntfy</b> অ্যাপটা নামান (Play Store বা App Store, ফ্রি)।</li>
          <li>অ্যাপে + চেপে এই নামটা হুবহু দিন: <b className="wrap-anywhere select-all">{data.topic}</b></li>
          <li>“পরীক্ষা করুন” চাপুন। ফোনে খবর এলে হয়ে গেল।</li>
        </ol>
      )}
      {data && <p className="text-sm text-muted-foreground">নামটা কাউকে দেবেন না, জানলে সেও খবরগুলো দেখবে। খবরে কারও নাম বা নম্বর থাকে না, শুধু কতজন।</p>}
      <div role="status">{sent && <p className="font-medium text-primary">পাঠানো হয়েছে, ফোন দেখুন।</p>}</div>
      <ErrorNote>{error || (data?.error ? `শেষবার খবর পাঠানো যায়নি: ${data.error}` : "")}</ErrorNote>
    </section>
  );
}

/** The link to send to people. */
function Invite({ own }: { own: string }) {
  const [copied, setCopied] = useState(false);
  const link = own || `${location.origin}/volunteer`;
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <p className="min-w-56 flex-1 wrap-anywhere"><span className="block text-sm text-muted-foreground">এই লিংকটা ভলান্টিয়ারদের পাঠান</span><b>{link}</b></p>
      <Button size="sm" variant="secondary" onClick={copy}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}{copied ? "কপি হয়েছে" : "কপি করুন"}</Button>
    </section>
  );
}
