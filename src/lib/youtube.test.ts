import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAllUploads } from "./youtube";

function item(videoId: string, title: string) {
  return {
    snippet: {
      title,
      publishedAt: "2026-01-02T00:00:00Z",
      resourceId: { videoId },
      thumbnails: { medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` } },
    },
    contentDetails: { videoId, videoPublishedAt: "2026-01-01T00:00:00Z" },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAllUploads", () => {
  it("follows page tokens and skips unavailable videos", async () => {
    const pages = [
      { items: [item("a", "Artist - One | REACTION"), item("p", "Private video")], nextPageToken: "next" },
      { items: [item("b", "Artist - Two | REACTION"), item("d", "Deleted video")] },
    ];
    const fetchMock = vi.fn<(url: URL) => Promise<Response>>(async () => Response.json(pages.shift()));
    vi.stubGlobal("fetch", fetchMock);

    const uploads = await fetchAllUploads("key");

    expect(uploads).toEqual([
      {
        videoId: "a",
        title: "Artist - One | REACTION",
        publishedAt: "2026-01-01T00:00:00Z",
        thumbnailUrl: "https://i.ytimg.com/vi/a/mqdefault.jpg",
      },
      {
        videoId: "b",
        title: "Artist - Two | REACTION",
        publishedAt: "2026-01-01T00:00:00Z",
        thumbnailUrl: "https://i.ytimg.com/vi/b/mqdefault.jpg",
      },
    ]);

    const first = new URL(String(fetchMock.mock.calls[0][0]));
    expect(first.searchParams.get("playlistId")).toBe("UUBg9HKuLAop7g5aNKFCn1mg");
    expect(first.searchParams.get("maxResults")).toBe("50");
    expect(first.searchParams.get("key")).toBe("key");
    expect(new URL(String(fetchMock.mock.calls[1][0])).searchParams.get("pageToken")).toBe("next");
  });

  it("throws with the api error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: { message: "API key not valid" } }, { status: 400 })),
    );
    await expect(fetchAllUploads("bad")).rejects.toThrow("YouTube API 400: API key not valid");
  });
});
