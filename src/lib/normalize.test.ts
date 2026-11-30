import { describe, expect, it } from "vitest";
import { normalize, primaryArtist } from "./normalize";

describe("normalize", () => {
  it("strips accents and case", () => {
    expect(normalize("Beyoncé")).toBe("beyonce");
  });

  it("treats & as and", () => {
    expect(normalize("Jojo Mayer & Nerve")).toBe("jojo mayer and nerve");
  });

  it("unifies featuring markers", () => {
    expect(normalize("Song (ft. Drake)")).toBe("song feat drake");
    expect(normalize("Song featuring Drake")).toBe("song feat drake");
  });

  it("drops punctuation and extra whitespace", () => {
    expect(normalize("  Oh,   the Irony! ")).toBe("oh the irony");
    expect(normalize("Ain't No Love")).toBe("aint no love");
  });
});

describe("primaryArtist", () => {
  it("cuts at featuring and ampersand", () => {
    expect(primaryArtist("Jay-Z feat. Kanye West")).toBe("Jay-Z");
    expect(primaryArtist("Jojo Mayer & Nerve")).toBe("Jojo Mayer");
  });

  it("keeps commas that belong to the name", () => {
    expect(primaryArtist("Tyler, The Creator")).toBe("Tyler, The Creator");
  });
});
