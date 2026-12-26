import type { Metadata } from "next";
import Image from "next/image";
import icon from "@/app/icon.svg";

export const metadata: Metadata = { title: { absolute: "বাজার মনিটর" }, description: "শিগগিরই আসছে।", robots: { index: false, follow: false } };

/** Shown in place of the main site while it is closed (lib/site-gate.ts). */
export default function Closed() {
  return (
    <main className="grid flex-1 place-content-center justify-items-center gap-3 px-6 py-16 text-center">
      <Image src={icon} alt="" width={88} height={88} unoptimized loading="eager" />
      <h1 className="mt-2 text-3xl font-bold">বাজার মনিটর</h1>
      <p className="text-lg text-muted-foreground">সাইটটা শিগগিরই আসছে।</p>
    </main>
  );
}
