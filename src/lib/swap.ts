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

function artistKey(name: string) {
  return normalize(name.split(/\s+(?:feat\.?|ft\.|featuring)\s+/i)[0]);
}

function splitNote(name: string) {
  const note = name.match(TRAILING_NOTE);
  return note ? { name: name.slice(0, note.index).trim(), note: note[1] } : { name, note: "" };
}

export function correctSwappedArtists<T extends ParsedRow>(rows: T[]): T[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.parseOk && row.artist) {
      const key = artistKey(row.artist);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return rows.map((row) => {
    if (!row.parseOk || !row.artist || !row.title || STANDARD_FORMAT.test(row.rawTitle)) return row;
    const own = artistKey(row.artist);
    if (counts.get(own) !== 1) return row;

    const { name, note } = splitNote(row.title);
    const key = artistKey(name);
    if (!key || key === own || (counts.get(key) ?? 0) < MIN_KNOWN_REACTIONS) return row;

    const title = note ? `${row.artist} ${note}` : row.artist;
    return { ...row, artist: name, title, ...searchFields(name, title) };
  });
}
