export type Kind = "song" | "album";

export type ParsedTitle = {
  artist: string | null;
  title: string | null;
  kind: Kind;
  isReaction: boolean;
  parseOk: boolean;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

const REACTION_MARKER = /[\s|:\-–—([]*(?:full\s+)?(?:album\s+)?reaction[\s)\]!]*$/i;
const ALBUM_MARKER = /\b(?:full\s+)?album\b/i;
const TRAILING_NOISE = /[\s|:\-–—]+$/;

export function parseTitle(raw: string): ParsedTitle {
  const decoded = decodeEntities(raw).trim();
  const isReaction = /reaction/i.test(decoded);
  const kind: Kind = ALBUM_MARKER.test(decoded) ? "album" : "song";

  const stripped = decoded
    .replace(REACTION_MARKER, "")
    .replace(/\s*[|([]?\s*(?:full\s+)?album[)\]]?\s*$/i, "")
    .replace(TRAILING_NOISE, "")
    .trim();

  const separator = stripped.indexOf(" - ");
  const artist = separator > 0 ? stripped.slice(0, separator).trim() : "";
  const title = separator > 0 ? stripped.slice(separator + 3).trim() : "";

  if (!isReaction || !artist || !title) {
    return { artist: null, title: null, kind, isReaction, parseOk: false };
  }

  return { artist, title, kind, isReaction, parseOk: true };
}
