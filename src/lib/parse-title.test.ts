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

  it.each([
    ["Hot Mulligan- The Soundtrack To Missing A Slam Dunk REACTION", "Hot Mulligan", "The Soundtrack To Missing A Slam Dunk"],
    ["Dead By Sunrise – Inside Of Me REACTION", "Dead By Sunrise", "Inside Of Me"],
    ["Shinedown — Simple Man (Lynyrd Skynyrd Cover) [Live @ The Orange Peel] | SiriusXM REACTION", "Shinedown", "Simple Man (Lynyrd Skynyrd Cover) [Live @ The Orange Peel] | SiriusXM"],
    ["Jefferson Airplane -White Rabbit REACTION", "Jefferson Airplane", "White Rabbit"],
    ["Righteous Brothers -- Unchained Melody (Live, 1965) REACTION", "Righteous Brothers", "Unchained Melody (Live, 1965)"],
    ["twenty one pilots: Tear In My Heart REACTION", "twenty one pilots", "Tear In My Heart"],
    ["MARILYN MANSON :: This Is Halloween REACTION", "MARILYN MANSON", "This Is Halloween"],
    ["Relient K | Life After Death & Taxes REACTION", "Relient K", "Life After Death & Taxes"],
    ["Snow Tha Product || BZRP Music Sessions #39 REACTION", "Snow Tha Product", "BZRP Music Sessions #39"],
    ["Encoder · Pendulum REACTION", "Encoder", "Pendulum"],
    ["Black Sabbath ~ War Pigs REACTION", "Black Sabbath", "War Pigs"],
    ["Paledusk / HUGs REACTION", "Paledusk", "HUGs"],
    ["Top Gun • Take My Breath Away • Berlin REACTION", "Top Gun", "Take My Breath Away • Berlin"],
    ['Four Year Strong "Talking Myself in Circles"  REACTION', "Four Year Strong", "Talking Myself in Circles"],
    ['Ben Folds Five "Brick" Guitar Center Sessions on DIRECTV REACTION', "Ben Folds Five", "Brick"],
    ['Lost Dog Street Band, "September Doves," REACTION', "Lost Dog Street Band", "September Doves"],
    ["Dreamcatcher(드림캐쳐) 'BOCA' MV REACTION", "Dreamcatcher(드림캐쳐)", "BOCA"],
    ["Wordburglar “Rhyme Your Business” REACTION", "Wordburglar", "Rhyme Your Business"],
    ["'I FINK U FREEKY' by DIE ANTWOORD  REACTION", "DIE ANTWOORD", "I FINK U FREEKY"],
    ['"TURNSTILE LOVE CONNECTION" by TURNSTILE REACTION', "TURNSTILE", "TURNSTILE LOVE CONNECTION"],
    ["Supernova by Nic D & Loveless REACTION", "Nic D & Loveless", "Supernova"],
    ["THE ENERGY IS WILD! | PROF ‘Cutthroat’ Reaction", "PROF", "Cutthroat"],
    ["THIS IS A BANGER! The Rose (더로즈) – Back To Me REACTION", "The Rose (더로즈)", "Back To Me"],
    ["FIRST TIME LISTENING! twenty one pilots: Car Radio REACTION", "twenty one pilots", "Car Radio"],
    ["*VERY EMOTIONAL* NF- FEAR (FULL EP REACTION)", "NF", "FEAR"],
    ["Chanda Lynn- NOT ONE MOREREACTION", "Chanda Lynn", "NOT ONE MORE"],
    ["That Funny Feeling -- Bo Burnham (from \"Inside\") REACTION", "That Funny Feeling", 'Bo Burnham (from "Inside")'],
    ["Riley! \"Another Round of Radical 'Ritas, Please\" (ft. Tades Sanville of Hot Mulligan) REACTION", "Riley!", "Another Round of Radical 'Ritas, Please"],
    ["Ben Quad \"It's Just A Title\" REACTION", "Ben Quad", "It's Just A Title"],
    ["Jay-Z - 99 Problems (Reaction)", "Jay-Z", "99 Problems"],
    ["Silverstein - Smile In Your Sleep REACTION", "Silverstein", "Smile In Your Sleep"],
    ["South Park - Kyle's Mom's a B**** REACTION", "South Park", "Kyle's Mom's a B****"],
    ['Lee "Scratch" Perry - I Am a Psychiatrist | REACTION', 'Lee "Scratch" Perry', "I Am a Psychiatrist"],
    ['Afterlife (from the Netflix series "Devil May Cry") - Evanescence  REACTION', 'Afterlife (from the Netflix series "Devil May Cry")', "Evanescence"],
    ['"God Called in Sick Today" - AFI REACTION', "AFI", "God Called in Sick Today"],
    ["THIS IS A BANGER! *Driveways - Sleep Paralysis* REACTION", "Driveways", "Sleep Paralysis"],
    ["THE ENERGY IS PERFECT *Digital Underground - Same Song (feat. 2Pac)* REACTION", "Digital Underground", "Same Song (feat. 2Pac)"],
    ["Hot Mulligan - *Equip Sunglasses* REACTION", "Hot Mulligan", "Equip Sunglasses"],
    ["FIRST TIME HEARING!! NF - WHY (REACTION)", "NF", "WHY"],
  ])("parses %s", (raw, artist, title) => {
    expect(parseTitle(raw)).toMatchObject({ artist, title, parseOk: true });
  });

  it("tags EP reactions as albums", () => {
    expect(parseTitle("SICK SICK SOUL Ren x The Skinner Brothers *FULL EP REACTION*").kind).toBe("album");
  });

  it("does not split hyphenated words without spaces", () => {
    expect(parseTitle("2Pac-Lil Homies REACTION").parseOk).toBe(false);
  });

  it("flags non-reaction uploads", () => {
    expect(parseTitle("Q&A livestream")).toMatchObject({ isReaction: false, parseOk: false, artist: null, title: null });
  });

  it("keeps the cleaned full title for reactions it cannot split", () => {
    expect(parseTitle("OUR FIRST Juice WRLD REACTION")).toEqual({
      artist: null,
      title: "OUR FIRST Juice WRLD",
      kind: "song",
      isReaction: true,
      parseOk: false,
    });
    expect(parseTitle("HARRY MACK DAY!! Omegle Bars 42 REACTION").title).toBe("Omegle Bars 42");
  });
});
