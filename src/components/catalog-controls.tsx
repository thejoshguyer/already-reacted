"use client";

import { CaretDownIcon, FunnelSimpleIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";

const DEBOUNCE_MS = 250;

const TYPE_OPTIONS = [
  { label: "All", view: "reactions", kind: "all" },
  { label: "Songs", view: "reactions", kind: "song" },
  { label: "Albums", view: "reactions", kind: "album" },
  { label: "Artists", view: "artists", kind: "all" },
] as const;

const SORT_OPTIONS = {
  reactions: [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "artist", label: "Artist A–Z" },
  ],
  artists: [
    { value: "artist", label: "Artist A–Z" },
    { value: "most", label: "Most reactions" },
    { value: "newest", label: "Latest reaction" },
  ],
} as const;

function typeHref(params: CatalogParams, option: (typeof TYPE_OPTIONS)[number]) {
  if (option.view === "artists") {
    return catalogHref(params, { view: "artists", kind: "all", artist: "", sort: "artist" });
  }
  return catalogHref(params, {
    view: "reactions",
    kind: option.kind,
    sort: params.view === "artists" ? "newest" : params.sort,
  });
}

export function CatalogControls({ params }: { params: CatalogParams }) {
  const router = useRouter();
  const [filter, setFilter] = useState(params.q);
  const [syncedQuery, setSyncedQuery] = useState(params.q);
  const [sentQuery, setSentQuery] = useState(params.q);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (params.q !== syncedQuery) {
    setSyncedQuery(params.q);
    if (params.q !== sentQuery) {
      setFilter(params.q);
      setSentQuery(params.q);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function go(patch: Partial<CatalogParams>) {
    startTransition(() => router.replace(catalogHref(params, patch), { scroll: false }));
  }

  function handleFilter(value: string) {
    setFilter(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = value.trim();
      setSentQuery(q);
      go({ q });
    }, DEBOUNCE_MS);
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end">
      <div className="flex-1">
        <label htmlFor="filter" className="mb-2 block text-sm font-medium">
          Filter
        </label>
        <div className="relative">
          <FunnelSimpleIcon
            size={18}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-fg"
            aria-hidden
          />
          <input
            id="filter"
            type="search"
            value={filter}
            onChange={(event) => handleFilter(event.target.value)}
            placeholder={params.view === "artists" ? "Artist name" : "Artist or title"}
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-border bg-surface pr-10 pl-10 transition-colors duration-150 placeholder:text-muted-fg/70 hover:border-muted-fg/50 focus:border-accent focus:outline-none focus-visible:outline-none"
          />
          {isPending && (
            <SpinnerGapIcon
              size={18}
              className="absolute top-1/2 right-3.5 -translate-y-1/2 animate-spin text-muted-fg"
              aria-hidden
            />
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div role="group" aria-label="Show" className="flex h-11 rounded-lg border border-border bg-surface p-1">
          {TYPE_OPTIONS.map((option) => {
            const active =
              option.view === "artists" ? params.view === "artists" : params.view === "reactions" && params.kind === option.kind;
            return (
              <Link
                key={option.label}
                href={typeHref(params, option)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={`flex items-center rounded-md px-3 text-sm font-medium transition-colors duration-150 ${
                  active ? "bg-fg text-bg" : "text-muted-fg hover:text-fg"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>

        <div>
          <label htmlFor="sort" className="mb-2 block text-sm font-medium">
            Sort by
          </label>
          <div className="relative">
            <select
              id="sort"
              value={params.sort}
              onChange={(event) => go({ sort: event.target.value as CatalogParams["sort"] })}
              className="h-11 cursor-pointer appearance-none rounded-lg border border-border bg-surface pr-10 pl-3.5 text-sm font-medium transition-colors duration-150 hover:border-muted-fg/50"
            >
              {SORT_OPTIONS[params.view].map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <CaretDownIcon
              size={16}
              weight="bold"
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-fg"
              aria-hidden
            />
          </div>
        </div>
      </div>
    </div>
  );
}
