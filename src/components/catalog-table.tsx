import { ArrowDownIcon, ArrowUpIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { Reaction } from "@/db";
import type { CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";
import { formatDate, videoUrl } from "@/lib/format";

function Artist({ name }: { name: string | null }) {
  return name ?? (
    <>
      <span aria-hidden>—</span>
      <span className="sr-only">Unknown artist</span>
    </>
  );
}

function KindBadge({ kind }: { kind: Reaction["kind"] }) {
  return kind === "album" ? (
    <span className="rounded-md bg-subtle px-2 py-0.5 text-xs font-semibold">Album</span>
  ) : (
    <span className="text-sm text-muted-fg">Song</span>
  );
}

export function SortHeader({
  label,
  params,
  active,
  direction,
  next,
}: {
  label: string;
  params: CatalogParams;
  active: boolean;
  direction: "ascending" | "descending";
  next: CatalogParams["sort"];
}) {
  const Arrow = direction === "ascending" ? ArrowUpIcon : ArrowDownIcon;
  return (
    <th scope="col" aria-sort={active ? direction : "none"} className="px-4 py-3 font-medium">
      <Link
        href={catalogHref(params, { sort: next })}
        scroll={false}
        className={`inline-flex items-center gap-1.5 rounded transition-colors duration-150 hover:text-fg ${
          active ? "text-fg" : ""
        }`}
      >
        {label}
        {active && <Arrow size={14} aria-hidden />}
      </Link>
    </th>
  );
}

export function CatalogTable({ rows, params }: { rows: Reaction[]; params: CatalogParams }) {
  const dateActive = params.sort !== "artist";

  return (
    <>
      <table className="hidden w-full text-left md:table">
        <thead className="border-b border-border text-sm text-muted-fg">
          <tr>
            <SortHeader label="Artist" params={params} active={!dateActive} direction="ascending" next="artist" />
            <th scope="col" className="px-4 py-3 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Type
            </th>
            <SortHeader
              label="Date"
              params={params}
              active={dateActive}
              direction={params.sort === "oldest" ? "ascending" : "descending"}
              next={params.sort === "newest" ? "oldest" : "newest"}
            />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.videoId} className="transition-colors duration-150 hover:bg-subtle/60">
              <td className="px-4 py-3 text-muted-fg">
                <Artist name={row.artist} />
              </td>
              <td className="px-4 py-3">
                <a
                  href={videoUrl(row.videoId)}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 font-medium hover:text-accent-fg"
                >
                  {row.title}
                  <ArrowUpRightIcon
                    size={14}
                    className="text-muted-fg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden
                  />
                  <span className="sr-only">(opens YouTube)</span>
                </a>
              </td>
              <td className="px-4 py-3">
                <KindBadge kind={row.kind} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-fg tabular-nums">
                <time dateTime={row.publishedAt.toISOString()}>{formatDate(row.publishedAt)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <li key={row.videoId}>
            <a
              href={videoUrl(row.videoId)}
              target="_blank"
              rel="noreferrer"
              className="flex items-start justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                {row.artist && <p className="text-sm text-muted-fg">{row.artist}</p>}
                <p className="font-medium">{row.title}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-sm text-muted-fg tabular-nums">
                <time dateTime={row.publishedAt.toISOString()}>{formatDate(row.publishedAt)}</time>
                {row.kind === "album" && <KindBadge kind="album" />}
              </div>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
