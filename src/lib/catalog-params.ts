import { normalize } from "./normalize";

export const VIEWS = ["reactions", "artists"] as const;
export const KINDS = ["all", "song", "album"] as const;
export const REACTION_SORTS = ["newest", "oldest", "artist"] as const;
export const ARTIST_SORTS = ["artist", "most", "newest"] as const;
export const PAGE_SIZE = 50;
const MAX_PAGE = 10_000;

type Sort = (typeof REACTION_SORTS)[number] | (typeof ARTIST_SORTS)[number];

export type CatalogParams = {
  view: (typeof VIEWS)[number];
  sort: Sort;
  kind: (typeof KINDS)[number];
  q: string;
  artist: string;
  letter: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function oneOf<T extends string>(options: readonly T[], value: string, fallback: T): T {
  return (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function usesLetters(p: Pick<CatalogParams, "view" | "sort" | "q">) {
  return p.view === "artists" && p.sort === "artist" && !p.q;
}

export function defaultSort(view: CatalogParams["view"]): Sort {
  return view === "artists" ? "artist" : "newest";
}

export function parseCatalogParams(sp: SearchParams): CatalogParams {
  const page = Math.floor(Number(first(sp.page)));
  const view = oneOf(VIEWS, first(sp.view), "reactions");
  const sorts = view === "artists" ? ARTIST_SORTS : REACTION_SORTS;
  return {
    view,
    sort: oneOf<Sort>(sorts, first(sp.sort), defaultSort(view)),
    kind: oneOf(KINDS, first(sp.kind), "all"),
    q: first(sp.q).trim(),
    artist: normalize(first(sp.artist)),
    letter: /^[a-z#]$/.test(first(sp.letter).toLowerCase()) ? first(sp.letter).toLowerCase() : "",
    page: page > 0 && page <= MAX_PAGE ? page : 1,
  };
}
