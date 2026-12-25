import { Skeleton } from "@/components/ui/skeleton";
import { num } from "@/lib/format";

/** The title of an admin page, with its controls beside it. */
export function AdminHeader({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="grid gap-1">
        <h1 className="text-2xl leading-tight font-bold sm:text-3xl">{title}</h1>
        {children && <div className="max-w-[68ch] text-muted-foreground">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, note, icon: Icon }: { label: string; value: number; note?: React.ReactNode; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="grid content-start gap-1 rounded-2xl border bg-card p-4 shadow-xs">
      <dt className="flex items-center justify-between gap-2 text-[15px] text-muted-foreground">{label}<Icon className="size-4.5 shrink-0" aria-hidden /></dt>
      <dd className="text-3xl leading-tight font-semibold">{num(value)}</dd>
      {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
    </div>
  );
}
export const Stats = ({ children }: { children: React.ReactNode }) => <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</dl>;

export function Waiting({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">আনা হচ্ছে…</span>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
    </div>
  );
}
