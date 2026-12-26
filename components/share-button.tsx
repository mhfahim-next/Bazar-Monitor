"use client";

import { CheckIcon, DownloadIcon, LinkIcon, Share2Icon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { type Card, drawCard } from "@/lib/share-card";
import { useLeave } from "@/lib/use-leave";
import { cn } from "@/lib/utils";

export function ShareButton({ card, path }: { card: Card; path: string }) {
  const [open, setOpen] = useState(false);
  const make = useCallback(() => drawCard(card), [card]);
  useLeave(() => setOpen(false));
  return (
    <>
      <Button type="button" variant="outline" className="bg-card" onClick={() => setOpen(true)}><Share2Icon aria-hidden />শেয়ার</Button>
      <Dialog title="দামটা শেয়ার করুন" open={open} onOpenChange={setOpen}>
        {open && <SharePreview make={make} path={path} file="bazar-dor.png" text={`${card.place}, ${card.name}: ${card.price} প্রতি ${card.unit} (${card.day})`} />}
      </Dialog>
    </>
  );
}

/** A picture with every way of sending it. Without a `path` there is only the picture. `make` has to stay the same function while the picture does. */
export function SharePreview({ make, text, path, file }: { make: () => Promise<Blob>; text: string; path?: string; file: string }) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = path === undefined ? "" : location.origin + path;

  useEffect(() => {
    let live = true;
    let made = "";
    make().then((blob) => {
      if (!live) return;
      made = URL.createObjectURL(blob);
      setImage({ file: new File([blob], file, { type: "image/png" }), url: made });
    }).catch((e) => { console.error("share picture", e); if (live) setFailed(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [make, file]);

  const canSend = image && navigator.canShare?.({ files: [image.file] });
  const copy = () => navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => prompt("লিংকটা কপি করুন", url));
  return (
    <>
      {image
        // eslint-disable-next-line @next/next/no-img-element -- made for this person only, nothing to optimise
        ? <img src={image.url} alt={text} className="max-h-[52dvh] w-full rounded-xl border bg-muted object-contain" />
        : <p className="grid h-72 place-items-center rounded-xl bg-muted px-4 text-center text-muted-foreground" role="status">{failed ? (url ? "ছবি বানানো যায়নি। নিচের লিংক দিয়ে শেয়ার করুন।" : "ছবি বানানো যায়নি। পাতাটা রিফ্রেশ করে আবার চেষ্টা করুন।") : "ছবি বানানো হচ্ছে…"}</p>}
      <div className="grid grid-cols-2 gap-2">
        {canSend && (
          <Button className="col-span-2" onClick={() => navigator.share({ files: [image.file], text: url ? `${text}\n${url}` : text }).catch(() => {})}>
            <Share2Icon aria-hidden />ছবিসহ শেয়ার করুন
          </Button>
        )}
        {url && <>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>Facebook</a>
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? <CheckIcon className="text-primary" aria-hidden /> : <LinkIcon aria-hidden />}<span aria-live="polite">{copied ? "কপি হয়েছে" : "লিংক কপি"}</span>
          </Button>
        </>}
        <a href={image?.url} download={file} aria-disabled={!image} className={buttonVariants({ variant: "outline", className: cn("aria-disabled:pointer-events-none aria-disabled:opacity-50", !url && "col-span-2") })}><DownloadIcon aria-hidden />ছবি নামান</a>
      </div>
    </>
  );
}
