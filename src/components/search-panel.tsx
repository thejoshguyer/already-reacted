"use client";

import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { VerdictSkeleton } from "./verdict-skeleton";

const DEBOUNCE_MS = 250;

export function SearchPanel({ initialQuery, children }: { initialQuery: string; children?: ReactNode }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);
  const [sentQuery, setSentQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    if (initialQuery !== sentQuery) {
      setQuery(initialQuery);
      setSentQuery(initialQuery);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function navigate(value: string) {
    clearTimeout(timer.current);
    const q = value.trim();
    setSentQuery(q);
    startTransition(() => {
      router.replace(q ? `/?q=${encodeURIComponent(q)}` : "/", { scroll: false });
    });
  }

  function handleChange(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(value), DEBOUNCE_MS);
  }

  function clear() {
    setQuery("");
    navigate("");
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-10">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(query);
        }}
      >
        <label htmlFor="search" className="mb-2 block text-sm font-medium">
          Song, album or artist
        </label>
        <div className="relative">
          <MagnifyingGlassIcon
            size={22}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-fg"
            aria-hidden
          />
          <input
            ref={inputRef}
            id="search"
            type="search"
            name="q"
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            placeholder="e.g. Elliott Smith Miss Misery"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-14 w-full rounded-xl border border-border bg-surface pr-14 pl-12 text-lg shadow-sm transition-colors duration-150 placeholder:text-muted-fg/70 hover:border-muted-fg/50 focus:border-accent focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-fg transition-colors duration-150 hover:bg-subtle hover:text-fg"
            >
              <XIcon size={18} aria-hidden />
            </button>
          )}
        </div>
      </form>

      <div aria-live="polite" aria-busy={isPending}>
        {isPending ? <VerdictSkeleton /> : children}
      </div>
    </div>
  );
}
