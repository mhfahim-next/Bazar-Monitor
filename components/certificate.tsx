"use client";

import { AwardIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { drawCertificate } from "@/lib/certificate";
import { monthLabel, num } from "@/lib/format";
import type { VolunteerMonth } from "@/lib/types";
import { SharePreview } from "./share-button";

/** Opens the certificate of one month, to keep or to send. */
export function Certificate({ name, work }: { name: string; work: VolunteerMonth }) {
  const [open, setOpen] = useState(false);
  const make = useCallback(() => drawCertificate(name, work), [name, work]);
  return (
    <>
      <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(true)}><AwardIcon aria-hidden />কৃতজ্ঞতাপত্র, {monthLabel(work.month)}</Button>
      <Dialog title={`${monthLabel(work.month)} মাসের কৃতজ্ঞতাপত্র`} open={open} onOpenChange={setOpen}>
        {open && <SharePreview make={make} file={`bazar-monitor-${work.month}.png`} text={`${name}: ${monthLabel(work.month)} মাসে ${num(work.days)} দিনে ${num(work.prices)}টি বাজারদর`} />}
      </Dialog>
    </>
  );
}
