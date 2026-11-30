import { normalize, searchFields } from "./normalize";

type ParsedRow = {
  rawTitle: string;
  artist: string | null;
  title: string | null;
  parseOk: boolean;
  artistSort: string;
  searchText: string;
};

const TRAILING_NOTE = /\s*([([][^)\]]*[)\]])\s*$/;
const MIN_KNOWN_REACTIONS = 2;
const STANDARD_FORMAT = /\|\s*reaction\W*$/i;
const WORD_BREAK = /[\s\-,.:|]/;
const POSSESSIVE = /^['’]s\s/;
const LEADING_SEPARATORS = /^(?:['’]s)?[\s\-,.:|]+/;
const TRAILING_SEPARATORS = /[\s\-,.:|]+$/;
const JOINS_ANOTHER_ARTIST = /^(?:&|\+|(?:and|x|with|feat|ft|featuring)\b)/i;
const CREDITS_SOMEONE_ELSE = /\bby\b/i;
const QUOTE_PAIRS: Record<string, string> = { "'": "'", '"': '"', "‘": "’", "“": "”" };

function dropUnmatchedQuote(title: string) {
  const close = QUOTE_PAIRS[title[0]];
  return close && !title.slice(1).includes(close) ? title.slice(1).trim() : title;
}

function artistKey(name: string) {
  return normalize(name.split(/\s+(?:feat\.?|ft\.|featuring)\s+/i)[0]);
}

function countArtists(rows: ParsedRow[]) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.parseOk && row.artist) {
      const key = artistKey(row.artist);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function isKnown(counts: Map<string, number>, key: string) {
  return key !== "" && (counts.get(key) ?? 0) >= MIN_KNOWN_REACTIONS;
}

function splitNote(name: string) {
  const note = name.match(TRAILING_NOTE);
  return note ? { name: name.slice(0, note.index).trim(), note: note[1] } : { name, note: "" };
}

function unswap<T extends ParsedRow>(row: T, counts: Map<string, number>): T {
  if (!row.parseOk || !row.artist || !row.title || STANDARD_FORMAT.test(row.rawTitle)) return row;
  const own = artistKey(row.artist);
  if (counts.get(own) !== 1) return row;

  const { name, note } = splitNote(row.title);
  const key = artistKey(name);
  if (key === own || !isKnown(counts, key)) return row;

  const title = note ? `${row.artist} ${note}` : row.artist;
  return { ...row, artist: name, title, ...searchFields(name, title) };
}

function splitKnownPrefix<T extends ParsedRow>(row: T, counts: Map<string, number>): T {
  if (row.parseOk || row.artist || !row.title) return row;
  const text = row.title;

  for (let i = text.length - 1; i > 0; i--) {
    if (!WORD_BREAK.test(text[i]) && !POSSESSIVE.test(text.slice(i))) continue;
    const artist = text.slice(0, i).replace(TRAILING_SEPARATORS, "");
    if (!isKnown(counts, artistKey(artist))) continue;

    const title = dropUnmatchedQuote(text.slice(i).replace(LEADING_SEPARATORS, "").trim());
    if (!title || JOINS_ANOTHER_ARTIST.test(title)) continue;
    if (CREDITS_SOMEONE_ELSE.test(title)) return row;
    return { ...row, artist, title, parseOk: true, ...searchFields(artist, title) };
  }
  return row;
}

export function repairArtists<T extends ParsedRow>(rows: T[]): T[] {
  const initialCounts = countArtists(rows);
  const unswapped = rows.map((row) => unswap(row, initialCounts));
  const counts = countArtists(unswapped);
  return unswapped.map((row) => splitKnownPrefix(row, counts));
}
