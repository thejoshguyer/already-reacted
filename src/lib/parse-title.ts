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

const REACTION_MARKER = /[\s|:\-–—([]*\*?(?:full\s+)?(?:\b(?:album|ep)\s+)?reaction[\s)\]!*]*$/i;
const ALBUM_MARKER = /\balbum\b|\bfull\s+ep\b|\bep\s+reaction\b/i;
const TRAILING_ALBUM = /\s*[|([]?\s*(?:full\s+)?album[)\]]?\s*$/i;
const HYPE_PREFIX = /^(?:\*[^*]+\*|[^a-z]*?[!?]+)\s*(?:\|\s*)?(?=\S)/;
const DASH_SEPARATOR = /\s+(?:-{1,2}|[–—])\s+/;
const STARRED = /\*([^*]+)\*$/;
const SEPARATOR =
  /\s+-{1,2}\s+|\s*[–—]\s*|(?<=\S)-{1,2}\s+|\s+-{1,2}(?=\S)|\s*::\s*|:\s+|\s*\|{1,2}\s*|\s+[~·•]\s+|\s+\/{1,2}\s+|\s+\.\s+/;
const QUOTES: Record<string, string> = { '"': '"', "“": "”", "‘": "’", "'": "'" };
const EDGE_PUNCTUATION = /^[\s,:|\-–—]+|[\s,:|\-–—]+$/g;

type Split = { artist: string; title: string };

function clean(s: string) {
  return s.replace(EDGE_PUNCTUATION, "").replace(/^\*([^*]+)\*$/, "$1").trim();
}

function findQuote(s: string) {
  for (let i = 0; i < s.length; i++) {
    const close = QUOTES[s[i]];
    if (!close) continue;
    if (s[i] === "'" && i > 0 && !/[\s(]/.test(s[i - 1])) continue;
    const end = s.indexOf(close, i + 1);
    if (end > i + 1) return { start: i, end };
  }
  return null;
}

function splitQuoted(s: string, quote: { start: number; end: number }): Split | null {
  const title = clean(s.slice(quote.start + 1, quote.end).replace(/[,.]+$/, ""));
  const before = clean(s.slice(0, quote.start));
  if (before) return { artist: before, title };
  const by = s.slice(quote.end + 1).match(/^\s*by\s+(.+)$/i);
  return by ? { artist: clean(by[1]), title } : null;
}

function splitOn(s: string, separator: RegExpExecArray): Split {
  return {
    artist: clean(s.slice(0, separator.index)),
    title: clean(s.slice(separator.index + separator[0].length)),
  };
}

function splitTitle(s: string): Split | null {
  const starred = s.match(STARRED);
  if (starred && (DASH_SEPARATOR.test(starred[1]) || findQuote(starred[1]))) return splitTitle(starred[1]);

  const quote = findQuote(s);
  const dash = DASH_SEPARATOR.exec(s);
  if (dash && dash.index > 0) {
    const split = splitOn(s, dash);
    const quotedFirst = quote?.start === 0 && quote.end === dash.index - 1;
    return quotedFirst ? { artist: split.title, title: clean(s.slice(1, quote.end)) } : split;
  }

  const separator = SEPARATOR.exec(s);

  if (quote && (!separator || quote.start < separator.index)) return splitQuoted(s, quote);
  if (separator && separator.index > 0) return splitOn(s, separator);

  const by = s.match(/^(.+?)\s+by\s+(.+)$/);
  return by ? { artist: clean(by[2]), title: clean(by[1]) } : null;
}

export function parseTitle(raw: string): ParsedTitle {
  const decoded = decodeEntities(raw).trim();
  const isReaction = /reaction/i.test(decoded);
  const kind: Kind = ALBUM_MARKER.test(decoded) ? "album" : "song";

  const stripped = decoded
    .replace(REACTION_MARKER, "")
    .replace(TRAILING_ALBUM, "")
    .replace(HYPE_PREFIX, "")
    .trim();

  if (!isReaction) return { artist: null, title: null, kind, isReaction, parseOk: false };

  const split = splitTitle(stripped);
  if (!split?.artist || !split.title) {
    return { artist: null, title: clean(stripped) || null, kind, isReaction, parseOk: false };
  }

  return { ...split, kind, isReaction, parseOk: true };
}
