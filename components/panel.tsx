import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A shadcn card with a heading. */
export function Panel({ title, hint, action, className, children }: {
  title: string; hint?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 text-base shadow-xs [--card-spacing:--spacing(5)]", className)}>
      {/* On a phone the action goes under the heading, where there is room for it. */}
      <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle className="text-lg font-semibold"><h2>{title}</h2></CardTitle>
        {hint && <CardDescription className="text-[15px]">{hint}</CardDescription>}
        {action && <CardAction className="max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
