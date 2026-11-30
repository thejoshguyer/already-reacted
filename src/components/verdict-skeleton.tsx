export function VerdictSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="size-8 animate-pulse rounded-full bg-subtle" />
        <div className="h-8 w-56 animate-pulse rounded-md bg-subtle" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="aspect-video animate-pulse bg-subtle" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-1/3 animate-pulse rounded bg-subtle" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-subtle" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
