import { describe, expect, it } from "vitest";
import { catalogHref } from "./catalog-url";

const base = { view: "reactions", sort: "artist", kind: "album", q: "tool", artist: "", letter: "", page: 3 } as const;

describe("catalogHref", () => {
  it("drops defaults", () => {
    expect(catalogHref(base, { sort: "newest", kind: "all", q: "" })).toBe("/catalog");
  });

  it("resets the page when filters change", () => {
    expect(catalogHref(base, { kind: "song" })).toBe("/catalog?q=tool&kind=song&sort=artist");
  });

  it("omits the directory's default sort", () => {
    expect(catalogHref(base, { view: "artists", sort: "artist", kind: "all", q: "" })).toBe("/catalog?view=artists");
    expect(catalogHref(base, { view: "artists", sort: "most", kind: "all", q: "" })).toBe(
      "/catalog?view=artists&sort=most",
    );
  });

  it("links to one artist's reactions", () => {
    expect(catalogHref(base, { sort: "newest", kind: "all", q: "", artist: "2pac" })).toBe("/catalog?artist=2pac");
  });

  it("links to a letter only in the A–Z artist directory", () => {
    const directory = { ...base, view: "artists", kind: "all", q: "" } as const;
    expect(catalogHref(directory, { letter: "b" })).toBe("/catalog?view=artists&letter=b");
    expect(catalogHref(directory, { letter: "#" })).toBe("/catalog?view=artists&letter=%23");
    expect(catalogHref({ ...directory, letter: "b" }, { sort: "most" })).toBe("/catalog?view=artists&sort=most");
  });

  it("keeps an explicit page", () => {
    expect(catalogHref(base, { page: 4 })).toBe("/catalog?q=tool&kind=album&sort=artist&page=4");
  });
});
