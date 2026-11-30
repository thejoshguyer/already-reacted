import { describe, expect, it } from "vitest";
import { catalogHref } from "./catalog-url";

const base = { sort: "artist", kind: "album", q: "tool", page: 3 } as const;

describe("catalogHref", () => {
  it("drops defaults", () => {
    expect(catalogHref(base, { sort: "newest", kind: "all", q: "" })).toBe("/catalog");
  });

  it("resets the page when filters change", () => {
    expect(catalogHref(base, { kind: "song" })).toBe("/catalog?q=tool&kind=song&sort=artist");
  });

  it("keeps an explicit page", () => {
    expect(catalogHref(base, { page: 4 })).toBe("/catalog?q=tool&kind=album&sort=artist&page=4");
  });
});
