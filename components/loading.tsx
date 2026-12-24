import { Skeleton } from "@/components/ui/skeleton";

export function Loading({ label = "দাম আনা হচ্ছে…" }: { label?: string }) {
  return (
    <div role="status" className="grid gap-3">
      <p className="text-muted-foreground">{label}</p>
      <Skeleton className="h-12 rounded-xl" />
      <div className="grid gap-2.5 md:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[86px] rounded-2xl" />)}
      </div>
    </div>
  );
}
