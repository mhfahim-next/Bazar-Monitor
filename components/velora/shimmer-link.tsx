import { cn } from "@/lib/utils";
import { QuickLink } from "@/components/quick-link";

/** The page's one main action: a pill with a light that sweeps over it. */
export function ShimmerLink({ className, children, ...props }: React.ComponentProps<typeof QuickLink>) {
  return (
    <QuickLink {...props} className={cn(
      "relative inline-flex h-12 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-full bg-primary px-6 text-lg font-semibold whitespace-nowrap text-primary-foreground shadow-lg shadow-primary/25 transition-[transform,box-shadow] duration-300 hover:shadow-xl hover:shadow-primary/35 focus-visible:rounded-full active:scale-[0.98] motion-safe:hover:scale-[1.03] [&_svg]:size-5", className)}>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      <span aria-hidden className="absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_50%,transparent_75%)] motion-safe:animate-shimmer" />
    </QuickLink>
  );
}
