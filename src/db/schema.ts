import { sql } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const reactions = pgTable(
  "reactions",
  {
    videoId: text("video_id").primaryKey(),
    rawTitle: text("raw_title").notNull(),
    artist: text("artist"),
    title: text("title"),
    kind: text("kind", { enum: ["song", "album"] }).notNull().default("song"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    searchText: text("search_text").notNull().default(""),
    artistSort: text("artist_sort").notNull().default(""),
    parseOk: boolean("parse_ok").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    locked: boolean("locked").notNull().default(false),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reactions_search_trgm").using("gin", sql`${t.searchText} gin_trgm_ops`),
    index("reactions_artist_sort_idx").on(t.artistSort, t.publishedAt),
    index("reactions_published_idx").on(t.publishedAt),
  ],
);

export type Reaction = typeof reactions.$inferSelect;
export type NewReaction = typeof reactions.$inferInsert;
