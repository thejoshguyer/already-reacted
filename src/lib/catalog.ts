import { and, asc, count, countDistinct, desc, eq, ne, sql, type SQL } from "drizzle-orm";
import { db, reactions, type Reaction } from "@/db";
import { ARTIST_SORTS, PAGE_SIZE, REACTION_SORTS, usesLetters, type CatalogParams } from "./catalog-params";
import { normalize } from "./normalize";
import { visible } from "./visible";

export { parseCatalogParams, type CatalogParams } from "./catalog-params";

const ORDER: Record<(typeof REACTION_SORTS)[number], SQL[]> = {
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
    p.artist ? eq(reactions.artistSort, p.artist) : undefined,
  );
  const order = ORDER[p.sort as (typeof REACTION_SORTS)[number]] ?? ORDER.newest;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(reactions)
      .where(where)
      .orderBy(...order, asc(reactions.videoId))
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

export type ArtistSummary = { key: string; name: string; reactions: number; latest: Date };

const firstLetter = sql<string>`case when ${reactions.artistSort} ~ '^[a-z]' then left(${reactions.artistSort}, 1) else '#' end`;

export async function getArtists(p: CatalogParams) {
  const query = normalize(p.q);
  const letter = usesLetters(p) ? p.letter || "a" : "";
  const base = and(
    visible,
    ne(reactions.artistSort, ""),
    query ? sql`${reactions.artistSort} like ${`%${query}%`}` : undefined,
  );
  const where = letter ? and(base, eq(firstLetter, letter)) : base;

  const total = count();
  const latest = sql<Date>`max(${reactions.publishedAt})`.mapWith(reactions.publishedAt);
  const name = sql<string>`mode() within group (order by ${reactions.artist})`;
  const order: Record<(typeof ARTIST_SORTS)[number], SQL[]> = {
    artist: [asc(reactions.artistSort)],
    most: [desc(total), asc(reactions.artistSort)],
    newest: [desc(latest), asc(reactions.artistSort)],
  };

  const rowsQuery = db
    .select({ key: reactions.artistSort, name, reactions: total, latest })
    .from(reactions)
    .where(where)
    .groupBy(reactions.artistSort)
    .orderBy(...(order[p.sort as (typeof ARTIST_SORTS)[number]] ?? order.artist));

  const [rows, [{ artists }], letters] = await Promise.all([
    letter ? rowsQuery : rowsQuery.limit(PAGE_SIZE).offset((p.page - 1) * PAGE_SIZE),
    db.select({ artists: countDistinct(reactions.artistSort) }).from(reactions).where(base),
    db.selectDistinct({ letter: firstLetter }).from(reactions).where(base).orderBy(firstLetter),
  ]);

  return {
    rows: rows satisfies ArtistSummary[],
    total: artists,
    pageCount: letter ? 1 : Math.max(1, Math.ceil(artists / PAGE_SIZE)),
    letter,
    letters: letters.map((l) => l.letter),
  };
}
