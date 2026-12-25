/** The title row at the top of every page, with the page's main control beside it. */
export function PageHeader({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="grid gap-2">
        <h1 className="text-3xl leading-tight font-bold sm:text-[2.75rem]">{title}</h1>
        {children && <div className="max-w-[58ch] text-muted-foreground sm:text-lg">{children}</div>}
      </div>
      {action}
    </div>
  );
}
