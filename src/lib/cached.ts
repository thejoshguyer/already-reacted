import { cacheLife, cacheTag } from "next/cache";
import { getArtists, getCatalog, getLatest, getStats, type CatalogParams } from "./catalog";
import { searchReactions } from "./search";

export const REACTIONS_TAG = "reactions";

export async function cachedSearch(query: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(REACTIONS_TAG);
  return searchReactions(query);
}

export async function cachedCatalog(params: CatalogParams) {
  "use cache";
  cacheLife("hours");
  cacheTag(REACTIONS_TAG);
  return getCatalog(params);
}

export async function cachedArtists(params: CatalogParams) {
  "use cache";
  cacheLife("hours");
  cacheTag(REACTIONS_TAG);
  return getArtists(params);
}

export async function cachedStats() {
  "use cache";
  cacheLife("hours");
  cacheTag(REACTIONS_TAG);
  return getStats();
}

export async function cachedLatest(limit: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(REACTIONS_TAG);
  return getLatest(limit);
}
