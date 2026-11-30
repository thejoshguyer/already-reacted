import { beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db, reactions } from "@/db";
import { hasTestDatabase, resetDatabase } from "@/db/test-db";
import { classify, searchReactions } from "./search";
import { syncReactions } from "./sync";

function hit(videoId: string, searchText: string, score: number, artist = "A", title = "T") {
  return {
    videoId,
    artist,
    title,
    kind: "song" as const,
    publishedAt: new Date("2026-01-01"),
    thumbnailUrl: "",
    score,
    searchText,
  };
}

describe("classify", () => {
  it("treats hits containing every query word as matches", () => {
    const { matches, close } = classify("jabon jojo", [hit("a", "jojo mayer and nerve jabon", 0.3)]);
    expect(matches.map((m) => m.videoId)).toEqual(["a"]);
    expect(close).toEqual([]);
  });

  it("treats high-scoring partial hits as close", () => {
    const { matches, close } = classify("miss misry", [hit("a", "elliott smith miss misery", 0.6)]);
    expect(matches).toEqual([]);
    expect(close.map((c) => c.videoId)).toEqual(["a"]);
  });

  it("judges artist-prefixed queries on the title alone", () => {
    const row = hit("a", "elliott smith miss misery", 0.7, "Elliott Smith", "Miss Misery");
    expect(classify("elliott smith between the bars", [row]).close).toEqual([]);
    expect(classify("elliott smith miss misry", [row]).close.map((c) => c.videoId)).toEqual(["a"]);
  });

  it("matches queries that differ only in spacing", () => {
    const rows = [hit("a", "2pac picture me rollin", 0.2), hit("b", "abandoned pools ruin your life", 0.2)];
    expect(classify("2 pac", rows).matches.map((m) => m.videoId)).toEqual(["a"]);
    expect(classify("abandonedpools", rows).matches.map((m) => m.videoId)).toEqual(["b"]);
  });

  it("does not treat very short joined queries as matches", () => {
    expect(classify("a b", [hit("a", "ab testing", 0.2)]).matches).toEqual([]);
  });

  it("drops weak hits", () => {
    expect(classify("between the bars", [hit("a", "elliott smith miss misery", 0.2)])).toEqual({
      matches: [],
      close: [],
    });
  });
});

describe("searchReactions", () => {
  it("returns empty for blank queries without touching the database", async () => {
    const spy = vi.spyOn(db, "select");
    expect(await searchReactions("   ")).toEqual({ status: "empty" });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe.runIf(hasTestDatabase)("searchReactions against the database", () => {
  beforeAll(async () => {
    await resetDatabase();
    const upload = (videoId: string, title: string) => ({
      videoId,
      title,
      publishedAt: "2026-01-01T00:00:00Z",
      thumbnailUrl: "",
    });
    await syncReactions([
      upload("jojo", "Jojo Mayer &amp; Nerve - Jabon | REACTION"),
      upload("miss", "Elliott Smith - Miss Misery | REACTION"),
      upload("hidden", "Hidden Artist - Secret Song | REACTION"),
      upload("removed", "Gone Artist - Gone Song | REACTION"),
      upload("odd", "Secret Song livestream"),
      upload("pac", "2Pac - Picture Me Rollin' | REACTION"),
      upload("pacific", "Pacific Skyline - Sharks With Lasers | REACTION"),
      upload("tlc", "TLC - Ain't 2 Proud 2 Beg | REACTION"),
      upload("unsplit", "Thanos vs J Robert Oppenheimer. Epic Rap Battles of History REACTION"),
    ]);
    await db.update(reactions).set({ hidden: true, locked: true }).where(eq(reactions.videoId, "hidden"));
    await syncReactions([
      upload("jojo", "Jojo Mayer &amp; Nerve - Jabon | REACTION"),
      upload("miss", "Elliott Smith - Miss Misery | REACTION"),
      upload("hidden", "Hidden Artist - Secret Song | REACTION"),
      upload("odd", "Secret Song livestream"),
      upload("pac", "2Pac - Picture Me Rollin' | REACTION"),
      upload("pacific", "Pacific Skyline - Sharks With Lasers | REACTION"),
      upload("tlc", "TLC - Ain't 2 Proud 2 Beg | REACTION"),
      upload("unsplit", "Thanos vs J Robert Oppenheimer. Epic Rap Battles of History REACTION"),
    ]);
  });

  it("says yes regardless of case and ampersands", async () => {
    for (const q of ["jojo mayer and nerve jabon", "JABON", "Jojo Mayer & Nerve"]) {
      const verdict = await searchReactions(q);
      expect(verdict.status).toBe("yes");
      if (verdict.status === "yes") expect(verdict.matches.map((m) => m.videoId)).toEqual(["jojo"]);
    }
  });

  it("ranks spacing variants above fuzzy lookalikes", async () => {
    const verdict = await searchReactions("2 pac");
    expect(verdict.status).toBe("yes");
    if (verdict.status === "yes") expect(verdict.matches.map((m) => m.videoId)).toEqual(["pac"]);
  });

  it("offers close matches for typos", async () => {
    const verdict = await searchReactions("miss misry");
    expect(verdict.status).toBe("close");
    if (verdict.status === "close") expect(verdict.close.map((c) => c.videoId)).toEqual(["miss"]);
  });

  it("compares the song part when the query starts with the artist", async () => {
    const verdict = await searchReactions("elliott smith miss misry");
    expect(verdict.status).toBe("close");
  });

  it("says no and lists the artist's other reactions", async () => {
    const verdict = await searchReactions("elliott smith between the bars");
    expect(verdict.status).toBe("no");
    if (verdict.status === "no") expect(verdict.sameArtist.map((r) => r.videoId)).toEqual(["miss"]);
  });

  it("finds reactions whose title could not be split", async () => {
    const verdict = await searchReactions("epic rap battles oppenheimer");
    expect(verdict.status).toBe("yes");
    if (verdict.status === "yes") expect(verdict.matches.map((m) => m.videoId)).toEqual(["unsplit"]);
  });

  it("never returns hidden, removed or non-reaction rows", async () => {
    for (const q of ["secret song", "gone song", "livestream"]) {
      expect(await searchReactions(q)).toEqual({ status: "no", sameArtist: [] });
    }
  });
});
