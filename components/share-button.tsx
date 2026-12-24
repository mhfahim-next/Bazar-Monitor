"use client";

import { Share2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { type Card, drawCard } from "@/lib/share-card";

export function ShareButton({ card, path }: { card: Card; path: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" className="bg-card" onClick={() => setOpen(true)}><Share2Icon aria-hidden />শেয়ার</Button>
      <Dialog title="দামটা শেয়ার করুন" open={open} onOpenChange={setOpen}>
        {open && <Preview card={card} path={path} />}
      </Dialog>
    </>
  );
}

function Preview({ card, path }: { card: Card; path: string }) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const url = location.origin + path;
  const text = `${card.place}, ${card.name}: ${card.price} প্রতি ${card.unit} (${card.day})`;

  useEffect(() => {
    let live = true;
    let made = "";
    drawCard(card).then((blob) => {
      if (!live) return;
      made = URL.createObjectURL(blob);
      setImage({ file: new File([blob], "bazar-dor.png", { type: "image/png" }), url: made });
    }).catch((e) => { console.error("share card", e); if (live) setFailed(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [card]);

  const canSend = image && navigator.canShare?.({ files: [image.file] });
  return (
    <>
      {image
        // eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise
        ? <img src={image.url} alt={text} className="aspect-square w-full rounded-xl border" />
        : <p className="grid aspect-square place-items-center rounded-xl bg-muted text-muted-foreground" role="status">{failed ? "ছবি বানানো যায়নি। নিচের লিংক দিয়ে শেয়ার করুন।" : "ছবি বানানো হচ্ছে…"}</p>}
      <div className="grid grid-cols-2 gap-2">
        {canSend && (
          <Button className="col-span-2" onClick={() => navigator.share({ files: [image.file], text: `${text}\n${url}` }).catch(() => {})}>
            <Share2Icon aria-hidden />ছবিসহ শেয়ার করুন
          </Button>
        )}
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>Facebook</a>
        {image && <a href={image.url} download="bazar-dor.png" className={buttonVariants({ variant: "secondary", className: "col-span-2" })}>ছবি নামিয়ে রাখুন</a>}
      </div>
    </>
  );
}
