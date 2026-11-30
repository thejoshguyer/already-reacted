import { defaultSort, usesLetters, type CatalogParams } from "./catalog-params";

export function catalogHref(current: CatalogParams, patch: Partial<CatalogParams>) {
  const next = { ...current, page: 1, ...patch };
  const params = new URLSearchParams();
  if (next.view !== "reactions") params.set("view", next.view);
  if (next.artist) params.set("artist", next.artist);
  if (next.q) params.set("q", next.q);
  if (next.letter && usesLetters(next)) params.set("letter", next.letter);
  if (next.kind !== "all") params.set("kind", next.kind);
  if (next.sort !== defaultSort(next.view)) params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/catalog?${query}` : "/catalog";
}
