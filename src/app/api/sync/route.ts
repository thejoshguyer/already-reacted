import { revalidateTag } from "next/cache";
import { REACTIONS_TAG } from "@/lib/cached";
import { syncReactions } from "@/lib/sync";
import { fetchAllUploads } from "@/lib/youtube";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return new Response("YOUTUBE_API_KEY is not set", { status: 500 });
  }

  const uploads = await fetchAllUploads(apiKey);
  const { inserted, updated, removed, unparsed } = await syncReactions(uploads);
  if (inserted || updated || removed) revalidateTag(REACTIONS_TAG, "max");

  return Response.json({
    uploads: uploads.length,
    inserted,
    updated,
    removed,
    unparsed: unparsed.map(({ videoId, title }) => ({ videoId, title })),
  });
}
