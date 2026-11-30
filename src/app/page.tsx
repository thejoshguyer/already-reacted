import Link from "next/link";
import { Suspense } from "react";
import { ReactionGrid } from "@/components/reaction-card";
import { RequestLink } from "@/components/request-link";
import { SearchPanel } from "@/components/search-panel";
import { StatsStrip, StatsStripSkeleton } from "@/components/stats-strip";
import { Verdict } from "@/components/verdict";
import { VerdictSkeleton } from "@/components/verdict-skeleton";
import { cachedLatest, cachedSearch } from "@/lib/cached";

async function SearchResults({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";

  return (
    <SearchPanel initialQuery={query}>
      {query && <Verdict result={await cachedSearch(query)} />}
    </SearchPanel>
  );
}

async function LatestReactions() {
  return <ReactionGrid reactions={await cachedLatest(12)} />;
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-16 pt-12 sm:pt-20">
      <section className="space-y-8">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-4xl leading-[1.05] font-bold sm:text-6xl">Has Double Take reacted to it?</h1>
          <p className="text-lg text-muted-fg">
            Check any song or album against every reaction video on the channel before you request it.
          </p>
          <p className="text-muted-fg">
            Don&apos;t see a song you want? <RequestLink>Request a reaction</RequestLink>
          </p>
        </div>
        <Suspense fallback={<SearchPanel initialQuery="" />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </section>

      <Suspense fallback={<StatsStripSkeleton />}>
        <StatsStrip />
      </Suspense>

      <section className="space-y-6" aria-labelledby="latest">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="latest" className="text-2xl font-bold">
            Latest reactions
          </h2>
          <Link
            href="/catalog"
            className="text-sm font-medium text-accent-fg underline-offset-4 transition-colors hover:underline"
          >
            Browse the catalog
          </Link>
        </div>
        <Suspense fallback={<VerdictSkeleton />}>
          <LatestReactions />
        </Suspense>
      </section>
    </div>
  );
}
