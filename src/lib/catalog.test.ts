import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, reactions } from "@/db";
import { hasTestDatabase, resetDatabase } from "@/db/test-db";
import { getArtists, getCatalog, getLatest, getStats, parseCatalogParams, type CatalogParams } from "./catalog";
import { syncReactions } from "./sync";

const params = (patch: Partial<CatalogParams> = {}): CatalogParams => ({ ...parseCatalogParams({}), ...patch });

describe("parseCatalogParams", () => {
  it("falls back to defaults for garbage", () => {
    expect(parseCatalogParams({ sort: "foo", page: "-3", kind: "x", view: "y" })).toEqual({
      view: "reactions",
      sort: "newest",
      kind: "all",
      q: "",
      artist: "",
      letter: "",
      page: 1,
    });
  });

  it("defaults the artist directory to A–Z and only allows its own sorts", () => {
    expect(parseCatalogParams({ view: "artists" }).sort).toBe("artist");
    expect(parseCatalogParams({ view: "artists", sort: "most" }).sort).toBe("most");
    expect(parseCatalogParams({ view: "artists", sort: "oldest" }).sort).toBe("artist");
    expect(parseCatalogParams({ sort: "most" }).sort).toBe("newest");
  });

  it("reads a letter for the artist directory", () => {
    expect(parseCatalogParams({ view: "artists", letter: "B" }).letter).toBe("b");
    expect(parseCatalogParams({ view: "artists", letter: "#" }).letter).toBe("#");
    expect(parseCatalogParams({ view: "artists", letter: "bb" }).letter).toBe("");
    expect(parseCatalogParams({ view: "artists", letter: "é" }).letter).toBe("");
  });

  it("reads an artist filter", () => {
    expect(parseCatalogParams({ artist: " 2pac " }).artist).toBe("2pac");
  });

  it("rejects page numbers too large to query", () => {
    expect(parseCatalogParams({ page: "1e18" }).page).toBe(1);
    expect(parseCatalogParams({ page: "1e20" }).page).toBe(1);
  });

  it("floors fractional pages and reads the first array value", () => {
    expect(parseCatalogParams({ page: "2.7", sort: ["artist", "oldest"], q: [" Tool "] })).toMatchObject({
      sort: "artist",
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
      { videoId: "collab", title: "alpha feat. Zeta - Collab | REACTION", publishedAt: day(150), thumbnailUrl: "" },
      { videoId: "shout", title: "MID - Loud | REACTION", publishedAt: day(151), thumbnailUrl: "" },
    );
    await syncReactions(uploads);
    await db.update(reactions).set({ hidden: true }).where(eq(reactions.videoId, "hidden"));
  });

  it("pages newest first by default", async () => {
    const page = await getCatalog(parseCatalogParams({}));
    expect(page.total).toBe(124);
    expect(page.pageCount).toBe(3);
    expect(page.rows).toHaveLength(50);
    expect(page.rows[0].videoId).toBe("album");
  });

  it("sorts by artist, then newest within an artist", async () => {
    const { rows } = await getCatalog(params({ sort: "artist", kind: "all", q: "", page: 1 }));
    expect(rows[0].artist).toBe("alpha feat. Zeta");
    expect(rows[0].publishedAt > rows[1].publishedAt).toBe(true);
  });

  it("puts reactions without an artist last in artist order", async () => {
    const { rows } = await getCatalog(params({ sort: "artist", kind: "all", q: "", page: 3 }));
    expect(rows.at(-1)?.videoId).toBe("unsplit");
  });

  it("sorts oldest first", async () => {
    const { rows } = await getCatalog(params({ sort: "oldest", kind: "all", q: "", page: 1 }));
    expect(rows[0].videoId).toBe("unsplit");
  });

  it("filters by kind and text", async () => {
    expect((await getCatalog(params({ sort: "newest", kind: "album", q: "", page: 1 }))).rows.map((r) => r.videoId)).toEqual([
      "album",
    ]);
    expect((await getCatalog(params({ sort: "newest", kind: "all", q: "song 119", page: 1 }))).total).toBe(1);
  });

  it("returns an empty page past the end", async () => {
    const page = await getCatalog(params({ sort: "newest", kind: "all", q: "", page: 9 }));
    expect(page.rows).toEqual([]);
    expect(page.pageCount).toBe(3);
  });

  it("counts visible reactions and artists", async () => {
    const stats = await getStats();
    expect(stats).toMatchObject({ reactions: 124, artists: 4 });
    expect(stats.latest?.videoId).toBe("album");
  });

  it("filters reactions to one artist, including collaborations", async () => {
    const page = await getCatalog(params({ artist: "alpha" }));
    expect(page.total).toBe(41);
    expect(page.rows[0].videoId).toBe("collab");
  });

  it("groups reactions by main artist in the directory", async () => {
    const page = await getArtists(params({ view: "artists", sort: "artist" }));
    expect(page.total).toBe(4);
    expect(page.rows.map((r) => r.key)).toEqual(["alpha"]);
    expect(page.rows[0]).toMatchObject({ name: "alpha", reactions: 41 });
    const m = await getArtists(params({ view: "artists", sort: "artist", letter: "m" }));
    expect(m.rows[0]).toMatchObject({ name: "Mid", reactions: 41 });
    expect(page.rows[0].latest).toEqual(new Date(Date.UTC(2025, 0, 1) + 150 * 86_400_000));
  });

  it("sorts the directory by reaction count and by latest reaction", async () => {
    const most = await getArtists(params({ view: "artists", sort: "most" }));
    expect(most.rows.map((r) => r.key)).toEqual(["alpha", "mid", "zeta", "tool"]);
    const newest = await getArtists(params({ view: "artists", sort: "newest" }));
    expect(newest.rows[0].key).toBe("tool");
  });

  it("filters the directory by artist name", async () => {
    const page = await getArtists(params({ view: "artists", sort: "artist", q: "ZET" }));
    expect(page.rows.map((r) => r.key)).toEqual(["zeta"]);
  });

  it("lists the latest visible reactions", async () => {
    expect((await getLatest(2)).map((r) => r.videoId)).toEqual(["album", "shout"]);
  });
});

describe.runIf(hasTestDatabase)("artist directory by letter", () => {
  beforeAll(async () => {
    await resetDatabase();
    const titles = ["Abba - Waterloo", "Adele - Hello", "Blur - Song 2", "10 Years - Wasteland", "(AEIOU) - Odd"];
    await syncReactions(
      titles.map((t, i) => ({
        videoId: `l${i}`,
        title: `${t} | REACTION`,
        publishedAt: new Date(Date.UTC(2025, 0, i + 1)).toISOString(),
        thumbnailUrl: "",
      })),
    );
  });

  it("shows one letter at a time when sorted A–Z, starting at A", async () => {
    const page = await getArtists(params({ view: "artists", sort: "artist" }));
    expect(page.letter).toBe("a");
    expect(page.rows.map((r) => r.key)).toEqual(["abba", "adele", "aeiou"]);
    expect(page.pageCount).toBe(1);
  });

  it("groups names that start with a number or symbol under #", async () => {
    const page = await getArtists(params({ view: "artists", sort: "artist", letter: "#" }));
    expect(page.rows.map((r) => r.key)).toEqual(["10 years"]);
  });

  it("lists which letters have artists", async () => {
    const page = await getArtists(params({ view: "artists", sort: "artist", letter: "b" }));
    expect(page.letters).toEqual(["#", "a", "b"]);
    expect(page.total).toBe(5);
  });

  it("ignores the letter when filtering by name or sorting another way", async () => {
    expect((await getArtists(params({ view: "artists", sort: "artist", letter: "b", q: "e" }))).rows).toHaveLength(3);
    const most = await getArtists(params({ view: "artists", sort: "most", letter: "b" }));
    expect(most.letter).toBe("");
    expect(most.rows).toHaveLength(5);
  });
});
