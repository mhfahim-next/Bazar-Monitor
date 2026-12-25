"use client";

import { SmartphoneIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt(): Promise<{ outcome: string }> };

/** Shown only where it can work: Chrome-like browsers offer a prompt, iPhones need the share menu. */
export function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [iphone, setIphone] = useState(false);
  useEffect(() => {
    const offer = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const installed = () => setEvent(null);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    const open = matchMedia("(display-mode: standalone)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows, so not before it runs
    setIphone(!open && /iPhone|iPad/.test(navigator.userAgent));
    return () => { window.removeEventListener("beforeinstallprompt", offer); window.removeEventListener("appinstalled", installed); };
  }, []);
  if (event) {
    return (
      <Button variant="outline" className="justify-self-start bg-card" onClick={() => event.prompt().then(() => setEvent(null))}>
        <SmartphoneIcon aria-hidden />ফোনে অ্যাপের মতো বসান
      </Button>
    );
  }
  return iphone ? <p className="text-sm text-muted-foreground">অ্যাপের মতো রাখতে Safari-র শেয়ার বোতাম চেপে “Add to Home Screen” বেছে নিন।</p> : null;
}
