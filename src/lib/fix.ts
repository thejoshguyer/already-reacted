import { eq } from "drizzle-orm";
import { db, reactions, type Reaction } from "@/db";
import { searchFields } from "./normalize";
import type { Kind } from "./parse-title";

export type FixPatch = {
  artist?: string;
  title?: string;
  kind?: Kind;
  hidden?: boolean;
};

export async function applyFix(videoId: string, patch: FixPatch): Promise<Reaction> {
  const [current] = await db.select().from(reactions).where(eq(reactions.videoId, videoId));
  if (!current) throw new Error(`Unknown video ${videoId}`);

  const artist = patch.artist ?? current.artist;
  const title = patch.title ?? current.title;

  const [updated] = await db
    .update(reactions)
    .set({
      artist,
      title,
      kind: patch.kind ?? current.kind,
      hidden: patch.hidden ?? current.hidden,
      parseOk: Boolean(artist && title),
      locked: true,
      updatedAt: new Date(),
      ...searchFields(artist, title),
    })
    .where(eq(reactions.videoId, videoId))
    .returning();

  return updated;
}
