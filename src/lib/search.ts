import { and, desc, or, sql } from "drizzle-orm";
import { db, reactions, type Reaction } from "@/db";
import { normalize } from "./normalize";
import { visible } from "./visible";

export type SearchHit = Pick<Reaction, "videoId" | "artist" | "title" | "kind" | "publishedAt" | "thumbnailUrl"> & {
  score: number;
};

export type Verdict =
  | { status: "empty" }
  | { status: "yes"; matches: SearchHit[]; close: SearchHit[] }
  | { status: "close"; close: SearchHit[] }
  | { status: "no"; sameArtist: SearchHit[] };

const CLOSE_THRESHOLD = 0.45;
const CANDIDATE_LIMIT = 20;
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

export function classify(query: string, hits: (SearchHit & { searchText: string })[]) {
  const tokens = query.split(" ");
  const matches: SearchHit[] = [];
  const close: SearchHit[] = [];

  for (const { searchText, ...hit } of hits) {
    const words = new Set(searchText.split(" "));
    if (tokens.every((t) => words.has(t))) matches.push(hit);
    else if (closeness(query, hit) >= CLOSE_THRESHOLD) close.push(hit);
  }

  return { matches, close };
}

function containsAllWords(tokens: string[]) {
  return and(...tokens.map((t) => sql`(' ' || ${reactions.searchText} || ' ') like ${`% ${t} %`}`));
}

async function findCandidates(query: string) {
  const score = sql<number>`greatest(similarity(${reactions.searchText}, ${query}), word_similarity(${query}, ${reactions.searchText}))`;

  return db
    .select({ ...hitColumns, searchText: reactions.searchText, score })
    .from(reactions)
    .where(and(visible, or(sql`${score} > 0.3`, containsAllWords(query.split(" ")))))
    .orderBy(desc(score), desc(reactions.publishedAt))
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
  if (matches.length > 0) return { status: "yes", matches, close };
  if (close.length > 0) return { status: "close", close };

  return { status: "no", sameArtist: await findSameArtist(query) };
}
