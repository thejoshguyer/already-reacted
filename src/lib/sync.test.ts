import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, reactions } from "@/db";
import { hasTestDatabase, resetDatabase } from "@/db/test-db";
import { syncReactions } from "./sync";
import type { Upload } from "./youtube";

function upload(videoId: string, title: string): Upload {
  return {
    videoId,
    title,
    publishedAt: "2026-01-01T00:00:00Z",
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

async function row(videoId: string) {
  const [found] = await db.select().from(reactions).where(eq(reactions.videoId, videoId));
  return found;
}

describe.runIf(hasTestDatabase)("syncReactions", () => {
  beforeEach(resetDatabase);

  it("inserts parsed rows with search text", async () => {
    const result = await syncReactions([upload("a", "Jojo Mayer &amp; Nerve - Jabon | REACTION")]);

    expect(result).toMatchObject({ inserted: 1, updated: 0, removed: 0, unparsed: [] });
    expect(await row("a")).toMatchObject({
      artist: "Jojo Mayer & Nerve",
      title: "Jabon",
      kind: "song",
      parseOk: true,
      searchText: "jojo mayer and nerve jabon",
      artistSort: "jojo mayer",
    });
  });

  it("updates parsed fields when a title changes", async () => {
    await syncReactions([upload("a", "Artist - Old | REACTION")]);
    const result = await syncReactions([upload("a", "Artist - New | REACTION")]);

    expect(result).toMatchObject({ inserted: 0, updated: 1 });
    expect((await row("a")).title).toBe("New");
  });

  it("keeps manual fixes on locked rows", async () => {
    await syncReactions([upload("a", "Artist - Old | REACTION")]);
    await db
      .update(reactions)
      .set({ artist: "Fixed", title: "Fixed Title", searchText: "fixed fixed title", locked: true })
      .where(eq(reactions.videoId, "a"));

    await syncReactions([upload("a", "Someone - Else | REACTION")]);

    expect(await row("a")).toMatchObject({
      rawTitle: "Someone - Else | REACTION",
      artist: "Fixed",
      title: "Fixed Title",
      searchText: "fixed fixed title",
    });
  });

  it("marks missing videos removed and restores them when they return", async () => {
    await syncReactions([upload("a", "A - One | REACTION"), upload("b", "B - Two | REACTION")]);

    const result = await syncReactions([upload("a", "A - One | REACTION")]);
    expect(result.removed).toBe(1);
    expect((await row("b")).removedAt).not.toBeNull();

    await syncReactions([upload("a", "A - One | REACTION"), upload("b", "B - Two | REACTION")]);
    expect((await row("b")).removedAt).toBeNull();
  });

  it("never marks everything removed from an empty upload list", async () => {
    await syncReactions([upload("a", "A - One | REACTION")]);
    const result = await syncReactions([]);
    expect(result.removed).toBe(0);
    expect((await row("a")).removedAt).toBeNull();
  });

  it("stores and reports unparsed uploads", async () => {
    const odd = upload("c", "Livestream Q&A");
    const result = await syncReactions([odd]);

    expect(result.unparsed).toEqual([odd]);
    expect(await row("c")).toMatchObject({ parseOk: false, artist: null });
  });
});
