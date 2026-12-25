"use client";

import { FlagIcon } from "lucide-react";
import { useState } from "react";
import { flagReportAction } from "@/app/actions";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useLeave } from "@/lib/use-leave";
import { useSubmit } from "@/lib/use-submit";
import { CaptchaBox, ErrorNote } from "./captcha-box";

export function FlagButton({ id, what }: { id: number; what: string }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  useLeave(() => setOpen(false));
  const { box, error, setError, asked, pending, run } = useSubmit();
  if (sent) return <span className="text-sm text-muted-foreground" role="status">জানানো হয়েছে</span>;
  return (
    <>
      <button type="button" onClick={() => { setError(""); setOpen(true); }} aria-label={`${what}, এই দামটা ভুল`}
        className="-my-1 inline-flex items-center gap-1 rounded-md py-1 text-sm text-muted-foreground outline-none hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/40">
        <FlagIcon className="size-3.5" aria-hidden />ভুল দাম?
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">এই দামটা কি ভুল?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">{what}। তিনজন আলাদা মানুষ ভুল জানালে দামটা হিসাব থেকে বাদ যায়।</AlertDialogDescription>
          </AlertDialogHeader>
          <CaptchaBox box={box} asked={asked} />
          <ErrorNote>{error}</ErrorNote>
          <AlertDialogFooter>
            <AlertDialogCancel>থাক</AlertDialogCancel>
            <Button type="button" disabled={pending} onClick={() => run(() => flagReportAction(id), () => { setOpen(false); setSent(true); })}>
              {pending ? "জানানো হচ্ছে…" : "হ্যাঁ, ভুল"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
