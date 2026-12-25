import { Skeleton } from "@/components/ui/skeleton";

/** The shape of a product's page, so that nothing jumps when it arrives. */
export const ProductLoading = () => (
  <div role="status" className="grid gap-5">
    <span className="sr-only">দাম আনা হচ্ছে…</span>
    <Skeleton className="h-8 w-32 rounded-full" />
    <div className="flex items-center gap-4 sm:gap-5">
      <Skeleton className="size-20 rounded-2xl sm:size-24" />
      <div className="grid gap-2"><Skeleton className="h-10 w-40" /><Skeleton className="h-10 w-40 rounded-full" /></div>
    </div>
    <div className="grid gap-5 md:grid-cols-2"><Skeleton className="h-52 rounded-2xl" /><Skeleton className="h-52 rounded-2xl" /></div>
    <Skeleton className="h-96 rounded-2xl" />
  </div>
);

export function Loading({ label = "দাম আনা হচ্ছে…" }: { label?: string }) {
  return (
    <div role="status" className="grid gap-3">
      <p className="text-muted-foreground">{label}</p>
      <Skeleton className="h-12 rounded-full" />
      <div className="grid gap-2.5 md:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
      </div>
    </div>
  );
}
