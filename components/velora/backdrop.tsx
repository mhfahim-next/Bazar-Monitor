import { cn } from "@/lib/utils";

/** Morning light on a market stall: warm from the right, green from below. Place it inside a `relative` box. */
export const Backdrop = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-[radial-gradient(48%_70%_at_82%_40%,var(--glow-warm),transparent),radial-gradient(55%_55%_at_45%_100%,var(--glow-green),transparent)]", className)} />
);
