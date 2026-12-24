import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

/** A shadcn card with the site's heading style. */
export function Panel({ title, hint, action, className, children }: {
  title: string; hint?: string; action?: React.ReactNode; className?: string; children: React.ReactNode;
}) {
  return (
    <Card className={cn("block min-w-0 rounded-2xl p-5 text-base ring-border", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          {hint && <p className="text-[15px] text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
