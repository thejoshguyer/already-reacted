import { describe, expect, it } from "vitest";
import { normalize, searchFields } from "./normalize";
import { repairArtists } from "./artist-repair";

function row(videoId: string, artist: string | null, title: string | null, rawTitle = `${title} - ${artist} REACTION`) {
  return { videoId, rawTitle, artist, title, parseOk: Boolean(artist && title), ...searchFields(artist, title) };
}

const known = [row("k1", "Kendrick Lamar", "HUMBLE."), row("k2", "Kendrick Lamar", "DNA."), row("e1", "Evanescence", "Bring Me To Life"), row("e2", "Evanescence feat. Paul McCoy", "Lithium")];

function fixed(rows: ReturnType<typeof row>[], videoId: string) {
  return repairArtists(rows).find((r) => r.videoId === videoId);
}

describe("repairArtists: reversed titles", () => {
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

describe("repairArtists: titles that start with a known artist", () => {
  const catalog = [
    row("f1", "Fall Out Boy", "Centuries"),
    row("f2", "Fall Out Boy", "Immortals"),
    row("o1", "One Ok Rock", "Wherever you are"),
    row("o2", "One Ok Rock", "Decisions"),
    row("b1", "Bo Burnham", "Comedy"),
    row("b2", "Bo Burnham", "Repeat Stuff"),
    row("p1", "2Pac", "Changes"),
    row("p2", "2Pac", "Dear Mama"),
    row("j1", "Jay-Z", "99 Problems"),
    row("j2", "Jay-Z", "Izzo"),
    row("r1", "Rare", "Once"),
  ];

  const cases: [string, string, string][] = [
    ["Fall Out Boy-Light 'Em Up", "Fall Out Boy", "Light 'Em Up"],
    ["2Pac-Lil Homies", "2Pac", "Lil Homies"],
    ["One Ok Rock Yokohama Arena (Nobody's Home)", "One Ok Rock", "Yokohama Arena (Nobody's Home)"],
    ["Bo Burnham's Problem Solving Song", "Bo Burnham", "Problem Solving Song"],
    ["Fall Out Boy. Walk.", "Fall Out Boy", "Walk."],
    ["Fall Out Boy, Heading South (live)", "Fall Out Boy", "Heading South (live)"],
  ];

  it.each(cases)("splits %s", (title, artist, song) => {
    const rows = [...catalog, row("s", null, title)];
    expect(fixed(rows, "s")).toMatchObject({
      artist,
      title: song,
      parseOk: true,
      artistSort: normalize(artist),
    });
  });

  it("does not split where the next word joins another artist", () => {
    const rows = [...catalog, row("s", null, "Fall Out Boy & Friends Masterclass")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, parseOk: false });
  });

  it("does not credit the artist when the rest says it is by someone else", () => {
    const rows = [...catalog, row("s", null, "2Pac Inspired By Harry Mack's Freestyle")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, parseOk: false });
  });

  it("drops an unmatched opening quote from the title", () => {
    const rows = [...catalog, row("s", null, "2Pac 'Unfinished Business")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "2Pac", title: "Unfinished Business" });
  });

  it("keeps hyphenated artist names whole", () => {
    const rows = [...catalog, row("s", null, "Jay-Z Freestyle")];
    expect(fixed(rows, "s")).toMatchObject({ artist: "Jay-Z", title: "Freestyle" });
  });

  it("needs the artist to appear at least twice", () => {
    const rows = [...catalog, row("s", null, "Rare-Gem")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, title: "Rare-Gem", parseOk: false });
  });

  it("only matches whole words at the start", () => {
    const rows = [...catalog, row("s", null, "Fall Out Boyz Tribute")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, parseOk: false });
  });

  it("does not split when nothing follows the artist", () => {
    const rows = [...catalog, row("s", null, "Bo Burnham")];
    expect(fixed(rows, "s")).toMatchObject({ artist: null, parseOk: false });
  });
});
