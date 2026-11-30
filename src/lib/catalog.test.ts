import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, reactions } from "@/db";
import { hasTestDatabase, resetDatabase } from "@/db/test-db";
import { getCatalog, getLatest, getStats, parseCatalogParams } from "./catalog";
import { syncReactions } from "./sync";

describe("parseCatalogParams", () => {
  it("falls back to defaults for garbage", () => {
    expect(parseCatalogParams({ sort: "foo", page: "-3", kind: "x" })).toEqual({
      sort: "newest",
      kind: "all",
      q: "",
      page: 1,
    });
  });

  it("rejects page numbers too large to query", () => {
    expect(parseCatalogParams({ page: "1e18" }).page).toBe(1);
    expect(parseCatalogParams({ page: "1e20" }).page).toBe(1);
  });

  it("floors fractional pages and reads the first array value", () => {
    expect(parseCatalogParams({ page: "2.7", sort: ["artist", "oldest"], q: [" Tool "] })).toEqual({
      sort: "artist",
      kind: "all",
      q: "Tool",
      page: 2,
    });
  });
});

describe.runIf(hasTestDatabase)("catalog queries", () => {
  beforeAll(async () => {
    await resetDatabase();
    const day = (n: number) => new Date(Date.UTC(2025, 0, 1) + n * 86_400_000).toISOString();
    const uploads = Array.from({ length: 120 }, (_, i) => ({
      videoId: `v${i}`,
      title: `${["Zeta", "alpha", "Mid"][i % 3]} - Song ${i} | REACTION`,
      publishedAt: day(i),
      thumbnailUrl: "",
    }));
    uploads.push(
      { videoId: "album", title: "Tool - Lateralus FULL ALBUM REACTION", publishedAt: day(200), thumbnailUrl: "" },
      { videoId: "hidden", title: "Hidden - Song | REACTION", publishedAt: day(201), thumbnailUrl: "" },
      { videoId: "unsplit", title: "OUR FIRST Juice WRLD REACTION", publishedAt: day(-1), thumbnailUrl: "" },
    );
    await syncReactions(uploads);
    await db.update(reactions).set({ hidden: true }).where(eq(reactions.videoId, "hidden"));
  });

  it("pages newest first by default", async () => {
    const page = await getCatalog(parseCatalogParams({}));
    expect(page.total).toBe(122);
    expect(page.pageCount).toBe(3);
    expect(page.rows).toHaveLength(50);
    expect(page.rows[0].videoId).toBe("album");
  });

  it("sorts by artist, then newest within an artist", async () => {
    const { rows } = await getCatalog({ sort: "artist", kind: "all", q: "", page: 1 });
    expect(rows[0].artist).toBe("alpha");
    expect(rows[0].publishedAt > rows[1].publishedAt).toBe(true);
  });

  it("puts reactions without an artist last in artist order", async () => {
    const { rows } = await getCatalog({ sort: "artist", kind: "all", q: "", page: 3 });
    expect(rows.at(-1)?.videoId).toBe("unsplit");
  });

  it("sorts oldest first", async () => {
    const { rows } = await getCatalog({ sort: "oldest", kind: "all", q: "", page: 1 });
    expect(rows[0].videoId).toBe("unsplit");
  });

  it("filters by kind and text", async () => {
    expect((await getCatalog({ sort: "newest", kind: "album", q: "", page: 1 })).rows.map((r) => r.videoId)).toEqual([
      "album",
    ]);
    expect((await getCatalog({ sort: "newest", kind: "all", q: "song 119", page: 1 })).total).toBe(1);
  });

  it("returns an empty page past the end", async () => {
    const page = await getCatalog({ sort: "newest", kind: "all", q: "", page: 9 });
    expect(page.rows).toEqual([]);
    expect(page.pageCount).toBe(3);
  });

  it("counts visible reactions and artists", async () => {
    const stats = await getStats();
    expect(stats).toMatchObject({ reactions: 122, artists: 4 });
    expect(stats.latest?.videoId).toBe("album");
  });

  it("lists the latest visible reactions", async () => {
    expect((await getLatest(2)).map((r) => r.videoId)).toEqual(["album", "v119"]);
  });
});
