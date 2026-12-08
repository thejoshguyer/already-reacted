import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag, cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/youtube", () => ({ fetchAllUploads: vi.fn(async () => []) }));
vi.mock("@/lib/sync", () => ({
  syncReactions: vi.fn(async () => ({ inserted: 0, updated: 0, removed: 0, unparsed: [] })),
}));

const { GET } = await import("./route");

function request(token?: string) {
  return new Request("http://localhost/api/sync", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

describe("GET /api/sync", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "secret");
    vi.stubEnv("YOUTUBE_API_KEY", "key");
    revalidateTag.mockClear();
  });

  it("rejects requests without the cron secret", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("wrong"))).status).toBe(401);
  });

  it("expires cached pages so the next visitor sees the new data, even when nothing changed", async () => {
    const res = await GET(request("secret"));
    expect(res.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("reactions", { expire: 0 });
  });
});
