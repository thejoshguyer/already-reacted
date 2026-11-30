import Image from "next/image";
import { formatDate, videoUrl } from "@/lib/format";
import type { SearchHit } from "@/lib/search";

type CardReaction = Pick<SearchHit, "videoId" | "artist" | "title" | "kind" | "publishedAt" | "thumbnailUrl">;

export function ReactionCard({ reaction }: { reaction: CardReaction }) {
  const { videoId, artist, title, kind, publishedAt, thumbnailUrl } = reaction;

  return (
    <a
      href={videoUrl(videoId)}
      target="_blank"
      rel="noreferrer"
      className="group flex w-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors duration-200 hover:border-muted-fg/50"
    >
      <div className="relative aspect-video bg-subtle">
        {thumbnailUrl && (
          <Image
            src={thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-opacity duration-200 group-hover:opacity-90"
          />
        )}
        {kind === "album" && (
          <span className="absolute top-2 left-2 rounded-md bg-fg px-2 py-0.5 text-xs font-semibold text-bg">Album</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {artist && <p className="text-sm text-muted-fg">{artist}</p>}
        <p className="font-heading leading-snug font-semibold">{title}</p>
        <p className="mt-auto pt-2 text-sm text-muted-fg tabular-nums">
          <time dateTime={publishedAt.toISOString()}>{formatDate(publishedAt)}</time>
        </p>
      </div>
    </a>
  );
}

export function ReactionGrid({ reactions }: { reactions: CardReaction[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reactions.map((reaction) => (
        <li key={reaction.videoId} className="flex">
          <ReactionCard reaction={reaction} />
        </li>
      ))}
    </ul>
  );
}
