import { describe, expect, it } from "vitest";
import { parseTitle } from "./parse-title";

describe("parseTitle", () => {
  it("parses the standard format", () => {
    expect(parseTitle("Nothing but Thieves - Stray Dogs | REACTION")).toEqual({
      artist: "Nothing but Thieves",
      title: "Stray Dogs",
      kind: "song",
      isReaction: true,
      parseOk: true,
    });
  });

  it("decodes html entities", () => {
    expect(parseTitle("Jojo Mayer &amp; Nerve - Jabon | REACTION").artist).toBe("Jojo Mayer & Nerve");
  });

  it("leaves out-of-range numeric entities untouched", () => {
    expect(parseTitle("A - B &#99999999; | REACTION").title).toBe("B &#99999999;");
  });

  it("keeps commas inside titles", () => {
    expect(parseTitle("Oh, the Irony - Not My Chair, Not My Problem | REACTION").title).toBe(
      "Not My Chair, Not My Problem",
    );
  });

  it("splits on the first separator only", () => {
    expect(parseTitle("Artist - Song - Live | REACTION").title).toBe("Song - Live");
  });

  it("accepts a parenthesised marker and hyphenated artists", () => {
    expect(parseTitle("Jay-Z - 99 Problems (Reaction)")).toMatchObject({ artist: "Jay-Z", title: "99 Problems" });
  });

  it("detects album reactions", () => {
    expect(parseTitle("Tool - Lateralus FULL ALBUM REACTION")).toMatchObject({ kind: "album", title: "Lateralus" });
    expect(parseTitle("Linkin Park - Hybrid Theory | Album Reaction")).toMatchObject({
      kind: "album",
      title: "Hybrid Theory",
    });
  });

  it("flags non-reaction uploads", () => {
    expect(parseTitle("Q&A livestream")).toMatchObject({ isReaction: false, parseOk: false, artist: null });
  });

  it("flags reactions without an artist and title", () => {
    expect(parseTitle("Reacting to your comments | REACTION")).toMatchObject({ isReaction: true, parseOk: false });
  });
});
