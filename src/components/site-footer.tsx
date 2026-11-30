import { CHANNEL_URL } from "@/lib/links";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-8 text-sm text-muted-fg sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Unofficial index of{" "}
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-accent"
          >
            Double Take Reacts
          </a>
          . Not affiliated with the channel.
        </p>
        <p>Updated daily from YouTube.</p>
      </div>
    </footer>
  );
}
