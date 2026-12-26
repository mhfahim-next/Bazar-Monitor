"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";
import { setSiteAction, siteAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAdmin } from "./admin-context";
import { useData } from "./use-list";

/** Opens the main site to everyone, or hides it again. */
export function SiteSwitch() {
  const { lost } = useAdmin();
  const { data: open, setData: setOpen, error, setError } = useData<boolean>(siteAction);
  const [saving, setSaving] = useState(false);
  const change = async (next: boolean) => {
    setSaving(true);
    const res = await setSiteAction(next).catch(() => ({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", signedOut: false }));
    setSaving(false);
    if (res.signedOut) lost();
    setError(res.error ?? "");
    if (!res.error) setOpen(next);
  };
  if (open === null) return error ? <ErrorNote>{error}</ErrorNote> : <Skeleton className="h-22 rounded-2xl" />;
  const Icon = open ? EyeIcon : EyeOffIcon;
  return (
    <section aria-label="মূল সাইট" className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", open ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground")}><Icon className="size-5.5" aria-hidden /></span>
        <div className="min-w-52 flex-1" role="status">
          <p className="text-lg leading-tight font-semibold">{open ? "মূল সাইট খোলা আছে" : "মূল সাইট বন্ধ আছে"}</p>
          <p className="text-muted-foreground">{open ? "সবাই সাইটটা দেখতে পাচ্ছেন।" : "অন্যরা “শিগগিরই আসছে” লেখা দেখছেন। শুধু আপনি পুরো সাইট দেখেন।"}</p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant={open ? "outline" : "default"} disabled={saving} />}>{saving ? "বদলাচ্ছে…" : open ? "সাইট বন্ধ করুন" : "সাইট খুলে দিন"}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-xl font-bold">{open ? "মূল সাইট বন্ধ করবেন?" : "মূল সাইট সবার জন্য খুলবেন?"}</AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                {open ? "সবাই “শিগগিরই আসছে” লেখা দেখবেন। ভলান্টিয়ারদের পাতা আগের মতোই চলবে।" : "যে কেউ সাইটে ঢুকে দাম দেখতে আর দিতে পারবেন। পরে আবার বন্ধ করা যাবে।"}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>থাক</AlertDialogCancel>
              <AlertDialogAction onClick={() => change(!open)}>{open ? "বন্ধ করুন" : "খুলে দিন"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </section>
  );
}
