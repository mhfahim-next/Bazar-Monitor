import Image from "next/image";
import { TINT } from "@/lib/tint";
import { cn } from "@/lib/utils";

/** Pictures live in public/products. Pass product.picture: products added by the admin borrow another one's. */
export function ProductIcon({ id, category, className }: { id: string; category: string; className?: string }) {
  return (
    <span style={{ "--tint": TINT[category] ?? "#edf1ee" } as React.CSSProperties}
      className={cn("flex size-14 shrink-0 items-center justify-center rounded-xl bg-(--tint) dark:bg-[color-mix(in_oklab,var(--tint)_82%,black)]", className)}>
      <Image src={`/products/${id}.svg`} alt="" width={64} height={64} unoptimized className="h-[76%] w-auto" />
    </span>
  );
}
