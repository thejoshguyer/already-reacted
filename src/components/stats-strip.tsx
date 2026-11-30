import { cachedStats } from "@/lib/cached";
import { formatDate } from "@/lib/format";

export async function StatsStrip() {
  const { reactions, artists, latest } = await cachedStats();

  const items = [
    { label: "Reactions", value: reactions.toLocaleString("en-US") },
    { label: "Artists", value: artists.toLocaleString("en-US") },
    { label: "Latest upload", value: latest ? formatDate(latest.publishedAt) : "—" },
  ];

  return (
    <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-surface">
      {items.map(({ label, value }) => (
        <div key={label} className="px-4 py-5 sm:px-6">
          <dt className="text-sm text-muted-fg">{label}</dt>
          <dd className="mt-1 font-heading text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StatsStripSkeleton() {
  return <div className="h-[90px] animate-pulse rounded-xl border border-border bg-subtle sm:h-[98px]" aria-hidden />;
}
