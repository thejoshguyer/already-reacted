import { and, desc, or, sql } from "drizzle-orm";
import { db, reactions, type Reaction } from "@/db";
import { normalize } from "./normalize";
import { visible } from "./visible";

export type SearchHit = Pick<Reaction, "videoId" | "artist" | "title" | "kind" | "publishedAt" | "thumbnailUrl"> & {
  score: number;
};

export type Verdict =
  | { status: "empty" }
  | { status: "yes"; matches: SearchHit[]; hasMore: boolean }
  | { status: "close"; close: SearchHit[] }
  | { status: "no"; sameArtist: SearchHit[] };

const CLOSE_THRESHOLD = 0.45;
const CANDIDATE_LIMIT = 24;
const MIN_JOINED_LENGTH = 4;
const SAME_ARTIST_LIMIT = 8;

const hitColumns = {
  videoId: reactions.videoId,
  artist: reactions.artist,
  title: reactions.title,
  kind: reactions.kind,
  publishedAt: reactions.publishedAt,
  thumbnailUrl: reactions.thumbnailUrl,
};

function trigrams(text: string) {
  const grams = new Set<string>();
  for (const word of text.split(" ").filter(Boolean)) {
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i++) grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

function trigramSimilarity(a: string, b: string) {
  const x = trigrams(a);
  const y = trigrams(b);
  if (x.size === 0 || y.size === 0) return 0;
  let shared = 0;
  for (const gram of x) if (y.has(gram)) shared++;
  return shared / (x.size + y.size - shared);
}

function closeness(query: string, hit: SearchHit) {
  const artist = normalize(hit.artist ?? "");
  if (artist && query.startsWith(`${artist} `)) {
    return trigramSimilarity(query.slice(artist.length + 1), normalize(hit.title ?? ""));
  }
  return hit.score;
}

function matchesJoinedWords(joined: string, words: string[]) {
  for (let start = 0; start < words.length; start++) {
    let run = "";
    for (let end = start; end < words.length && run.length < joined.length; end++) {
      run += words[end];
      if (run === joined) return true;
    }
  }
  return false;
}

export function classify(query: string, hits: (SearchHit & { searchText: string })[]) {
  const tokens = query.split(" ");
  const joined = tokens.join("");
  const matches: SearchHit[] = [];
  const close: SearchHit[] = [];

  for (const { searchText, ...hit } of hits) {
    const words = searchText.split(" ");
    const wordSet = new Set(words);
    const isMatch =
      tokens.every((t) => wordSet.has(t)) ||
      (joined.length >= MIN_JOINED_LENGTH && matchesJoinedWords(joined, words));
    if (isMatch) matches.push(hit);
    else if (closeness(query, hit) >= CLOSE_THRESHOLD) close.push(hit);
  }

  return { matches, close };
}

function containsAllWords(tokens: string[]) {
  return and(...tokens.map((t) => sql`(' ' || ${reactions.searchText} || ' ') like ${`% ${t} %`}`));
}

async function findCandidates(query: string) {
  const score = sql<number>`greatest(similarity(${reactions.searchText}, ${query}), word_similarity(${query}, ${reactions.searchText}))`;
  const joined = query.replaceAll(" ", "");
  const likelyMatch = or(
    containsAllWords(query.split(" ")),
    joined.length >= MIN_JOINED_LENGTH
      ? sql`replace(${reactions.searchText}, ' ', '') like ${`%${joined}%`}`
      : undefined,
  );

  return db
    .select({ ...hitColumns, searchText: reactions.searchText, score })
    .from(reactions)
    .where(and(visible, or(sql`${score} > 0.3`, likelyMatch)))
    .orderBy(desc(sql`coalesce(${likelyMatch}, false)`), desc(score), desc(reactions.publishedAt))
    .limit(CANDIDATE_LIMIT);
}

async function findSameArtist(query: string): Promise<SearchHit[]> {
  return db
    .select({ ...hitColumns, score: sql<number>`0` })
    .from(reactions)
    .where(
      and(
        visible,
        sql`${reactions.artistSort} <> ''`,
        sql`${query} like ${reactions.artistSort} || ' %'`,
      ),
    )
    .orderBy(desc(reactions.publishedAt))
    .limit(SAME_ARTIST_LIMIT);
}

export async function searchReactions(input: string): Promise<Verdict> {
  const query = normalize(input);
  if (!query) return { status: "empty" };

  const { matches, close } = classify(query, await findCandidates(query));
  if (matches.length > 0) return { status: "yes", matches, hasMore: matches.length === CANDIDATE_LIMIT };
  if (close.length > 0) return { status: "close", close };

  return { status: "no", sameArtist: await findSameArtist(query) };
}
