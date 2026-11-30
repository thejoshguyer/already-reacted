import { and, eq, inArray, isNotNull, isNull, not, notInArray, or, sql } from "drizzle-orm";
import { db, reactions, type NewReaction } from "@/db";
import { decodeEntities, parseTitle } from "./parse-title";
import { searchFields } from "./normalize";
import { correctSwappedArtists } from "./swap";
import type { Upload } from "./youtube";

export type SyncResult = {
  inserted: number;
  updated: number;
  removed: number;
  unparsed: Upload[];
};

const BATCH_SIZE = 500;

type Row = NewReaction & {
  artist: string | null;
  title: string | null;
  parseOk: boolean;
  hidden: boolean;
  artistSort: string;
  searchText: string;
};

function toRow(upload: Upload): Row {
  const parsed = parseTitle(upload.title);
  return {
    videoId: upload.videoId,
    rawTitle: decodeEntities(upload.title),
    artist: parsed.artist,
    title: parsed.title,
    kind: parsed.kind,
    publishedAt: new Date(upload.publishedAt),
    thumbnailUrl: upload.thumbnailUrl,
    parseOk: parsed.parseOk,
    hidden: !parsed.isReaction,
    removedAt: null,
    ...searchFields(parsed.artist, parsed.title),
  };
}

const PARSED_COLUMNS = ["artist", "title", "kind", "parse_ok", "hidden", "search_text", "artist_sort"];

function unlessLocked(column: string) {
  return sql.raw(`case when reactions.locked then reactions.${column} else excluded.${column} end`);
}

const parsedFieldsChanged = and(
  not(reactions.locked),
  sql.raw(`(${PARSED_COLUMNS.map((c) => `reactions.${c} is distinct from excluded.${c}`).join(" or ")})`),
);

async function needsManualFix(uploads: Upload[], rows: Row[]) {
  const candidates = uploads.filter((_, i) => !rows[i].parseOk && !rows[i].hidden);
  if (candidates.length === 0) return [];

  const locked = await db
    .select({ videoId: reactions.videoId })
    .from(reactions)
    .where(and(eq(reactions.locked, true), inArray(reactions.videoId, candidates.map((u) => u.videoId))));
  const fixed = new Set(locked.map((r) => r.videoId));
  return candidates.filter((u) => !fixed.has(u.videoId));
}

export async function syncReactions(uploads: Upload[]): Promise<SyncResult> {
  const result: SyncResult = { inserted: 0, updated: 0, removed: 0, unparsed: [] };
  if (uploads.length === 0) return result;

  const rows = correctSwappedArtists(uploads.map(toRow));

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const written = await db
      .insert(reactions)
      .values(rows.slice(i, i + BATCH_SIZE))
      .onConflictDoUpdate({
        target: reactions.videoId,
        set: {
          rawTitle: sql`excluded.raw_title`,
          publishedAt: sql`excluded.published_at`,
          thumbnailUrl: sql`excluded.thumbnail_url`,
          removedAt: sql`null`,
          updatedAt: sql`now()`,
          artist: unlessLocked("artist"),
          title: unlessLocked("title"),
          kind: unlessLocked("kind"),
          parseOk: unlessLocked("parse_ok"),
          hidden: unlessLocked("hidden"),
          searchText: unlessLocked("search_text"),
          artistSort: unlessLocked("artist_sort"),
        },
        setWhere: or(
          sql`reactions.raw_title is distinct from excluded.raw_title`,
          sql`reactions.published_at is distinct from excluded.published_at`,
          sql`reactions.thumbnail_url is distinct from excluded.thumbnail_url`,
          isNotNull(reactions.removedAt),
          parsedFieldsChanged,
        ),
      })
      .returning({ inserted: sql<boolean>`xmax = 0` });

    for (const { inserted } of written) {
      if (inserted) result.inserted++;
      else result.updated++;
    }
  }

  const ids = rows.map((r) => r.videoId);
  const removed = await db
    .update(reactions)
    .set({ removedAt: new Date(), updatedAt: new Date() })
    .where(and(isNull(reactions.removedAt), notInArray(reactions.videoId, ids)))
    .returning({ videoId: reactions.videoId });
  result.removed = removed.length;
  result.unparsed = await needsManualFix(uploads, rows);

  return result;
}
