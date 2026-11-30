import { beforeEach, describe, expect, it } from "vitest";
import { hasTestDatabase, resetDatabase } from "@/db/test-db";
import { applyFix } from "./fix";
import { syncReactions } from "./sync";

const upload = (videoId: string, title: string) => ({
  videoId,
  title,
  publishedAt: "2026-01-01T00:00:00Z",
  thumbnailUrl: "",
});

describe.runIf(hasTestDatabase)("applyFix", () => {
  beforeEach(async () => {
    await resetDatabase();
    await syncReactions([upload("odd", "Reacting to Tool Lateralus!! | REACTION"), upload("ok", "A - B | REACTION")]);
  });

  it("fixes an unparsed row and locks it", async () => {
    const row = await applyFix("odd", { artist: "Tool", title: "Lateralus", kind: "album" });
    expect(row).toMatchObject({
      artist: "Tool",
      title: "Lateralus",
      kind: "album",
      parseOk: true,
      locked: true,
      searchText: "tool lateralus",
      artistSort: "tool",
    });
  });

  it("keeps existing fields it was not given", async () => {
    const row = await applyFix("ok", { title: "Better Title" });
    expect(row).toMatchObject({ artist: "A", title: "Better Title", searchText: "a better title", locked: true });
  });

  it("hides a row without marking it parsed", async () => {
    const row = await applyFix("odd", { hidden: true });
    expect(row).toMatchObject({ hidden: true, parseOk: false, locked: true });
  });

  it("rejects unknown videos", async () => {
    await expect(applyFix("missing", { title: "x" })).rejects.toThrow("Unknown video missing");
  });
});
