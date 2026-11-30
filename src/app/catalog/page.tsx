import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogControls } from "@/components/catalog-controls";
import { CatalogTable } from "@/components/catalog-table";
import { Pagination } from "@/components/pagination";
import { cachedCatalog } from "@/lib/cached";
import { parseCatalogParams } from "@/lib/catalog";
import { plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "Catalog",
  description: "Every Double Take Reacts reaction, sortable by artist and date.",
};

async function Catalog({ searchParams }: { searchParams: PageProps<"/catalog">["searchParams"] }) {
  const params = parseCatalogParams(await searchParams);
  const { rows, total, pageCount } = await cachedCatalog(params);
  const filtered = params.q !== "" || params.kind !== "all";

  return (
    <div className="space-y-6">
      <CatalogControls params={params} />
      <p className="text-sm text-muted-fg" aria-live="polite">
        {plural(total, "reaction", "reactions")}
        {filtered ? " match" : ""}
      </p>
      {rows.length > 0 ? (
        <CatalogTable rows={rows} params={params} />
      ) : (
        <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-medium">No reactions match these filters.</p>
          <Link
            href="/catalog"
            className="mt-2 inline-block text-sm font-medium text-accent-fg underline-offset-4 hover:underline"
          >
            Clear filters
          </Link>
        </div>
      )}
      <Pagination params={params} pageCount={pageCount} />
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="h-11 animate-pulse rounded-lg bg-subtle" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-lg bg-subtle/60" />
      ))}
    </div>
  );
}

export default function CatalogPage({ searchParams }: PageProps<"/catalog">) {
  return (
    <div className="space-y-8 pt-12 sm:pt-16">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-4xl font-bold sm:text-5xl">Catalog</h1>
        <p className="text-lg text-muted-fg">Every reaction on the channel, by artist or by date.</p>
      </div>
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
