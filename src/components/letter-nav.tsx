import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";

const LETTERS = ["#", ..."abcdefghijklmnopqrstuvwxyz"];

export function letterLabel(letter: string) {
  return letter === "#" ? "#" : letter.toUpperCase();
}

export function LetterNav({
  params,
  current,
  available,
}: {
  params: CatalogParams;
  current: string;
  available: string[];
}) {
  return (
    <nav aria-label="Artists by letter">
      <ul className="grid grid-cols-9 gap-1 md:grid-cols-[repeat(27,minmax(0,1fr))]">
        {LETTERS.map((letter) => {
          const label = letterLabel(letter);
          const base =
            "flex h-11 w-full items-center justify-center rounded-md text-sm font-semibold tabular-nums md:h-9";
          if (!available.includes(letter)) {
            return (
              <li key={letter}>
                <span aria-disabled="true" className={`${base} text-muted-fg opacity-40`}>
                  {label}
                </span>
              </li>
            );
          }
          const active = letter === current;
          return (
            <li key={letter}>
              <Link
                href={catalogHref(params, { letter })}
                scroll={false}
                aria-current={active ? "page" : undefined}
                aria-label={letter === "#" ? "Numbers and symbols" : label}
                className={`${base} transition-colors duration-150 ${
                  active ? "bg-fg text-bg" : "text-muted-fg hover:bg-subtle hover:text-fg"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const pagerClass = "flex h-11 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-medium";

export function LetterPager({
  params,
  current,
  available,
}: {
  params: CatalogParams;
  current: string;
  available: string[];
}) {
  const index = available.indexOf(current);
  const previous = available[index - 1];
  const next = available[index + 1];

  return (
    <nav aria-label="Previous and next letter" className="flex items-center justify-between gap-4">
      {previous ? (
        <Link
          href={catalogHref(params, { letter: previous })}
          className={`${pagerClass} bg-surface transition-colors duration-150 hover:border-muted-fg/50`}
        >
          <CaretLeftIcon size={16} aria-hidden />
          {letterLabel(previous)}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link
          href={catalogHref(params, { letter: next })}
          className={`${pagerClass} bg-surface transition-colors duration-150 hover:border-muted-fg/50`}
        >
          {letterLabel(next)}
          <CaretRightIcon size={16} aria-hidden />
        </Link>
      )}
    </nav>
  );
}
