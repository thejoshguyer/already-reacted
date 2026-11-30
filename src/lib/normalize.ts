export function normalize(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(ft|feat|featuring)\b\.?/g, " feat ")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const COLLABORATOR = /\s+(?:feat\.?|ft\.|featuring|&|x|and|with)\s+/i;

export function primaryArtist(artist: string): string {
  return artist.split(COLLABORATOR)[0].trim();
}

export function searchFields(artist: string | null, title: string | null) {
  return {
    searchText: normalize([artist, title].filter(Boolean).join(" ")),
    artistSort: artist ? normalize(primaryArtist(artist)) : "",
  };
}
