import { CheckCircleIcon, QuestionIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import type { ComponentType, ReactNode } from "react";
import { formatDate, plural } from "@/lib/format";
import type { Verdict as VerdictResult } from "@/lib/search";
import { ReactionGrid } from "./reaction-card";
import { RequestButton, RequestLink } from "./request-link";

function RequestCallout() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <p className="font-heading text-lg font-semibold">Want them to react to it?</p>
        <p className="mt-1 text-sm text-muted-fg">Song requests go through the channel&apos;s Buy Me a Coffee shop.</p>
      </div>
      <RequestButton className="self-start sm:self-auto">Request a reaction</RequestButton>
    </div>
  );
}

type IconComponent = ComponentType<{ size?: number; weight?: "fill"; className?: string; "aria-hidden"?: boolean }>;

function Heading({ icon: Icon, tone, title, detail }: { icon: IconComponent; tone: string; title: string; detail?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={32} weight="fill" className={`mt-0.5 shrink-0 ${tone}`} aria-hidden />
      <div>
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
        {detail && <p className="mt-1 text-muted-fg">{detail}</p>}
      </div>
    </div>
  );
}

export function Verdict({ result }: { result: VerdictResult }) {
  switch (result.status) {
    case "empty":
      return null;

    case "yes": {
      const [first] = result.matches;
      return (
        <div className="space-y-6">
          <Heading
            icon={CheckCircleIcon}
            tone="text-yes"
            title="Yes, reacted"
            detail={
              result.matches.length === 1
                ? `on ${formatDate(first.publishedAt)}`
                : plural(result.matches.length, "matching video", "matching videos")
            }
          />
          <ReactionGrid reactions={result.matches} />
          {result.close.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Similar reactions</h3>
              <ReactionGrid reactions={result.close} />
            </div>
          )}
        </div>
      );
    }

    case "close":
      return (
        <div className="space-y-6">
          <Heading icon={QuestionIcon} tone="text-close" title="Not an exact match" detail="Did you mean one of these?" />
          <ReactionGrid reactions={result.close} />
          <p className="text-sm text-muted-fg">
            None of these? <RequestLink>Request a reaction</RequestLink>
          </p>
        </div>
      );

    case "no": {
      const artist = result.sameArtist[0]?.artist;
      return (
        <div className="space-y-6">
          <Heading
            icon={XCircleIcon}
            tone="text-muted-fg"
            title="Not reacted to yet"
            detail={artist ? undefined : "Check the spelling, or try just the artist or the song name."}
          />
          <RequestCallout />
          {artist && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">
                Other {artist} reactions
              </h3>
              <ReactionGrid reactions={result.sameArtist} />
            </div>
          )}
        </div>
      );
    }
  }
}
