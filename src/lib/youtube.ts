export const CHANNEL_ID = "UCBg9HKuLAop7g5aNKFCn1mg";
export const UPLOADS_PLAYLIST_ID = `UU${CHANNEL_ID.slice(2)}`;

export type Upload = {
  videoId: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
};

type PlaylistItem = {
  snippet: {
    title: string;
    publishedAt: string;
    resourceId: { videoId: string };
    thumbnails?: Record<string, { url: string } | undefined>;
  };
  contentDetails?: { videoPublishedAt?: string };
};

type PlaylistPage = {
  items?: PlaylistItem[];
  nextPageToken?: string;
  error?: { message: string };
};

const UNAVAILABLE = new Set(["Private video", "Deleted video"]);

function toUpload({ snippet, contentDetails }: PlaylistItem): Upload {
  const thumbs = snippet.thumbnails ?? {};
  return {
    videoId: snippet.resourceId.videoId,
    title: snippet.title,
    publishedAt: contentDetails?.videoPublishedAt ?? snippet.publishedAt,
    thumbnailUrl: (thumbs.medium ?? thumbs.high ?? thumbs.default)?.url ?? "",
  };
}

export async function fetchAllUploads(apiKey: string): Promise<Upload[]> {
  const uploads: Upload[] = [];
  let pageToken: string | undefined;

  do {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet,contentDetails");
    url.searchParams.set("playlistId", UPLOADS_PLAYLIST_ID);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", apiKey);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url, { cache: "no-store" });
    const page = (await res.json()) as PlaylistPage;
    if (!res.ok) {
      throw new Error(`YouTube API ${res.status}: ${page.error?.message ?? res.statusText}`);
    }

    for (const item of page.items ?? []) {
      if (!UNAVAILABLE.has(item.snippet.title)) uploads.push(toUpload(item));
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  return uploads;
}
