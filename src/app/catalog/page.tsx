import { CaretLeftIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArtistTable } from "@/components/artist-table";
import { CatalogControls } from "@/components/catalog-controls";
import { CatalogTable } from "@/components/catalog-table";
import { LetterNav, LetterPager, letterLabel } from "@/components/letter-nav";
import { Pagination } from "@/components/pagination";
import { cachedArtists, cachedCatalog } from "@/lib/cached";
import { parseCatalogParams, type CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";
import { plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "Catalog",
  description: "Every Double Take Reacts reaction, sortable by artist and date.",
};

function EmptyState({ message, clearHref }: { message: string; clearHref: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <p className="font-medium">{message}</p>
      <Link
        href={clearHref}
        className="mt-2 inline-block text-sm font-medium text-accent-fg underline-offset-4 hover:underline"
      >
        Clear filters
      </Link>
    </div>
  );
}

async function ArtistDirectory({ params }: { params: CatalogParams }) {
  const { rows, total, pageCount, letter, letters } = await cachedArtists(params);

  return (
    <>
      <p className="text-sm text-muted-fg" aria-live="polite">
        {plural(total, "artist", "artists")}
        {params.q ? " match" : ""}
      </p>
      {letter && <LetterNav params={params} current={letter} available={letters} />}
      {letter && (
        <h2 className="font-heading text-2xl font-bold">
          {letter === "#" ? "Numbers and symbols" : letterLabel(letter)}
          <span className="ml-3 text-base font-medium text-muted-fg tabular-nums">
            {plural(rows.length, "artist", "artists")}
          </span>
        </h2>
      )}
      {rows.length > 0 ? (
        <ArtistTable rows={rows} params={params} />
      ) : (
        <EmptyState message="No artists match this filter." clearHref="/catalog?view=artists" />
      )}
      {letter ? (
        <LetterPager params={params} current={letter} available={letters} />
      ) : (
        <Pagination params={params} pageCount={pageCount} />
      )}
    </>
  );
}

async function ReactionList({ params }: { params: CatalogParams }) {
  const { rows, total, pageCount } = await cachedCatalog(params);
  const filtered = params.q !== "" || params.kind !== "all";
  const artistName = rows.map((r) => r.artist ?? "").sort((a, b) => a.length - b.length)[0];

  return (
    <>
      {params.artist && (
        <div className="space-y-2">
          <Link
            href={catalogHref(params, { view: "artists", artist: "", kind: "all", q: "", sort: "artist" })}
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-fg transition-colors hover:text-fg"
          >
            <CaretLeftIcon size={14} weight="bold" aria-hidden />
            All artists
          </Link>
          {artistName && <h2 className="text-2xl font-bold">{artistName}</h2>}
        </div>
      )}
      <p className="text-sm text-muted-fg" aria-live="polite">
        {plural(total, "reaction", "reactions")}
        {filtered ? " match" : ""}
      </p>
      {rows.length > 0 ? (
        <CatalogTable rows={rows} params={params} />
      ) : (
        <EmptyState
          message="No reactions match these filters."
          clearHref={catalogHref(params, { q: "", kind: "all", sort: "newest" })}
        />
      )}
      <Pagination params={params} pageCount={pageCount} />
    </>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/catalog">["searchParams"] }) {
  const params = parseCatalogParams(await searchParams);

  return (
    <div className="space-y-6">
      <CatalogControls params={params} />
      {params.view === "artists" ? <ArtistDirectory params={params} /> : <ReactionList params={params} />}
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
