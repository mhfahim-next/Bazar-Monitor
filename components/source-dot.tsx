import { cn } from "@/lib/utils";

/** Says whose price it is, in the same colours as the charts. */
export function Source({ official, children, className }: { official?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-start gap-1.5", className)}>
      <span aria-hidden className={cn("mt-[calc(0.5lh-0.3125rem)] size-2.5 shrink-0 rounded-full", official ? "bg-chart-2" : "bg-chart-1")} />{children}
    </span>
  );
}
