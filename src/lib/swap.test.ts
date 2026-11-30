import { describe, expect, it } from "vitest";
import { searchFields } from "./normalize";
import { correctSwappedArtists } from "./swap";

function row(videoId: string, artist: string | null, title: string | null, rawTitle = `${title} - ${artist} REACTION`) {
  return { videoId, rawTitle, artist, title, parseOk: Boolean(artist && title), ...searchFields(artist, title) };
}

const known = [row("k1", "Kendrick Lamar", "HUMBLE."), row("k2", "Kendrick Lamar", "DNA."), row("e1", "Evanescence", "Bring Me To Life"), row("e2", "Evanescence feat. Paul McCoy", "Lithium")];

function fixed(rows: ReturnType<typeof row>[], videoId: string) {
  return correctSwappedArtists(rows).find((r) => r.videoId === videoId);
}

describe("correctSwappedArtists", () => {
  it("swaps a one-off artist whose title is a known artist", () => {
    const rows = [...known, row("s", "Not Like Us", "Kendrick Lamar")];
    expect(fixed(rows, "s")).toMatchObject({
      artist: "Kendrick Lamar",
      title: "Not Like Us",
      artistSort: "kendrick lamar",
      searchText: "kendrick lamar not like us",
    });
  });

  it("matches known artists credited with collaborators", () => {
    const rows = [...known, row("s", "Afterlife", "Evanescence")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Evanescence", title: "Afterlife" });
  });

  it("moves a trailing note on the artist name onto the title", () => {
    const rows = [...known, row("s", "Afterlife", "Evanescence (Live Recording)")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Evanescence", title: "Afterlife (Live Recording)" });
  });

  it("leaves artists that appear more than once alone", () => {
    const rows = [...known, row("s", "Kendrick Lamar", "Evanescence")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Kendrick Lamar", title: "Evanescence" });
  });

  it("leaves titles that are not known artists alone", () => {
    const rows = [...known, row("s", "Solo Act", "Some Song")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Solo Act", title: "Some Song" });
  });

  it("does not use a single other reaction as proof", () => {
    const rows = [row("a", "Rare Band", "Tune"), row("s", "Tune Two", "Rare Band")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Tune Two", title: "Rare Band" });
  });

  it("does not shorten band names that contain and", () => {
    const rows = [row("f1", "First and Forever", "Song A"), row("f2", "First and Forever", "Song B"), row("s", "EVERGLOW", "FIRST")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "EVERGLOW", title: "FIRST" });
  });

  it("trusts titles in the channel's Artist - Title | REACTION format", () => {
    const rows = [...known, row("s", "Not Like Us", "Kendrick Lamar", "Not Like Us - Kendrick Lamar | REACTION")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Not Like Us", title: "Kendrick Lamar" });
  });

  it("skips rows without a split artist and title", () => {
    const rows = [...known, row("s", null, "Kendrick Lamar")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, title: "Kendrick Lamar" });
  });
});
