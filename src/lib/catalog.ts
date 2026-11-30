import { and, asc, count, countDistinct, desc, eq, sql, type SQL } from "drizzle-orm";
import { db, reactions, type Reaction } from "@/db";
import { normalize } from "./normalize";
import { visible } from "./visible";

export const SORTS = ["artist", "newest", "oldest"] as const;
export const KINDS = ["all", "song", "album"] as const;
export const PAGE_SIZE = 50;
const MAX_PAGE = 10_000;

export type CatalogParams = {
  sort: (typeof SORTS)[number];
  kind: (typeof KINDS)[number];
  q: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function oneOf<T extends string>(options: readonly T[], value: string, fallback: T): T {
  return (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function parseCatalogParams(sp: SearchParams): CatalogParams {
  const page = Math.floor(Number(first(sp.page)));
  return {
    sort: oneOf(SORTS, first(sp.sort), "newest"),
    kind: oneOf(KINDS, first(sp.kind), "all"),
    q: first(sp.q).trim(),
    page: page > 0 && page <= MAX_PAGE ? page : 1,
  };
}

const ORDER: Record<CatalogParams["sort"], SQL[]> = {
  artist: [asc(sql`${reactions.artistSort} = ''`), asc(reactions.artistSort), desc(reactions.publishedAt)],
  newest: [desc(reactions.publishedAt)],
  oldest: [asc(reactions.publishedAt)],
};

export async function getCatalog(p: CatalogParams) {
  const query = normalize(p.q);
  const where = and(
    visible,
    p.kind === "all" ? undefined : eq(reactions.kind, p.kind),
    query ? sql`${reactions.searchText} like ${`%${query}%`}` : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(reactions)
      .where(where)
      .orderBy(...ORDER[p.sort], asc(reactions.videoId))
      .limit(PAGE_SIZE)
      .offset((p.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(reactions).where(where),
  ]);

  return { rows, total, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getLatest(limit: number): Promise<Reaction[]> {
  return db.select().from(reactions).where(visible).orderBy(desc(reactions.publishedAt)).limit(limit);
}

export async function getStats() {
  const [[totals], [latest]] = await Promise.all([
    db
      .select({ reactions: count(), artists: countDistinct(sql`nullif(${reactions.artistSort}, '')`) })
      .from(reactions)
      .where(visible),
    getLatest(1),
  ]);
  return { ...totals, latest: latest ?? null };
}
