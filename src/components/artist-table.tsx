import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ArtistSummary } from "@/lib/catalog";
import type { CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";
import { formatDate, plural } from "@/lib/format";
import { SortHeader } from "./catalog-table";

function artistHref(params: CatalogParams, key: string) {
  return catalogHref(params, { view: "reactions", artist: key, kind: "all", q: "", sort: "newest" });
}

export function ArtistTable({ rows, params }: { rows: ArtistSummary[]; params: CatalogParams }) {
  return (
    <>
      <table className="hidden w-full text-left md:table">
        <thead className="border-b border-border text-sm text-muted-fg">
          <tr>
            <SortHeader label="Artist" params={params} active={params.sort === "artist"} direction="ascending" next="artist" />
            <SortHeader
              label="Reactions"
              params={params}
              active={params.sort === "most"}
              direction="descending"
              next="most"
            />
            <SortHeader
              label="Latest reaction"
              params={params}
              active={params.sort === "newest"}
              direction="descending"
              next="newest"
            />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.key} className="transition-colors duration-150 hover:bg-subtle/60">
              <td className="px-4 py-3">
                <Link href={artistHref(params, row.key)} className="font-medium hover:text-accent-fg">
                  {row.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-muted-fg tabular-nums">{row.reactions.toLocaleString("en-US")}</td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-fg tabular-nums">
                <time dateTime={row.latest.toISOString()}>{formatDate(row.latest)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <li key={row.key}>
            <Link href={artistHref(params, row.key)} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="font-medium">{row.name}</p>
                <p className="text-sm text-muted-fg tabular-nums">
                  {plural(row.reactions, "reaction", "reactions")} · Latest {formatDate(row.latest)}
                </p>
              </div>
              <CaretRightIcon size={16} className="shrink-0 text-muted-fg" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
