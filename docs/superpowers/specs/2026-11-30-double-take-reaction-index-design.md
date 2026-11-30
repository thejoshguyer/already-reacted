# Double Take Reaction Index — Design

## Intent

Double Take Reacts (YouTube `@DoubleTakeJC`, channel ID `UCBg9HKuLAop7g5aNKFCn1mg`) posts music reaction videos. Viewers and the channel need a quick, public way to check whether a song or album has already been reacted to, and to browse everything that has been covered. The site lives on Vercel and stays current on its own.

## Goals

- A prominent "Has this been reacted to?" search that answers yes/no immediately, with links to the matching video(s).
- A browsable catalog of every reaction, sortable by artist and by date.
- A Postgres database as the source of truth, synced automatically from YouTube.
- A professional, polished interface. All UI/UX decisions go through the `ui-ux-pro-max` skill.
- Code that reads as hand-written: no filler comments, no boilerplate leftovers.

## Identity

- Fan-made and unofficial for now. The site has its own neutral name, the footer states "Unofficial index of Double Take Reacts" with a link to the channel, and no channel logo or artwork is used. Video thumbnails from the YouTube API are fine.

## Non-goals

- User accounts, request submission, voting, or comments.
- An admin UI. Corrections are made directly in the database.
- Reacting to non-YouTube sources, or tracking other channels.

## Anti-goals

- Looking AI-generated or template-y (generic gradients, emoji icons, filler copy).
- A search that says "not reacted" when it has been, because of trivial differences (case, punctuation, "feat.", "&" vs "and", accents).
- Scraping that silently breaks; the official YouTube Data API is used instead.

## Constraints

- Hosting: Vercel (Hobby tier assumptions: one cron per day is fine).
- Database: Neon Postgres via the Vercel Marketplace integration (`DATABASE_URL`).
- YouTube Data API v3 key (`YOUTUBE_API_KEY`), server-side only. Free quota (10,000 units/day) is far more than needed: listing uploads costs 1 unit per 50 videos.

## Approaches considered

1. **Postgres + daily Vercel Cron sync (chosen).** Real database, hand-correctable rows, fast server-side search, cached pages revalidated after sync. Costs: two external services to connect.
2. **JSON file in repo, refreshed by a scheduled GitHub Action.** No database, but corrections mean commits and every update is a redeploy. Rejected: the user wants a database, and corrections need to be easy.
3. **Scraping YouTube without an API key.** Rejected: brittle and breaks without warning.

## Data source and parsing

- Source: the channel's uploads playlist (`UU` + channel ID suffix) via `playlistItems.list`, paged 50 at a time. Video details (publish date, thumbnail) come from the same response.
- Observed title format: `Artist - Title | REACTION`, e.g. `Nothing but Thieves - Stray Dogs | REACTION`. HTML entities are decoded (`&amp;` → `&`).
- Parsing: a video counts as a reaction only if its title contains "reaction" (case-insensitive); others are stored hidden. Strip the reaction marker (`| REACTION`, `(Reaction)`, etc.), then split on the first ` - ` into artist and title, so `Artist - Song - Live` gives title `Song - Live`. *(Builder's call, settled in review.)*
- The full backfill prints a report of every row with `parse_ok = false` so they can be fixed in one pass.
- Kind: `album` when the title contains "album" markers (e.g. "Full Album", "Album Reaction", "(Album)"); otherwise `song`. Can be corrected by hand.
- Titles that don't match the pattern are stored with `parse_ok = false`, artist null, the raw title kept, and hidden from the public site until fixed by hand.

## Data model

Table `reactions`:

| column | type | notes |
|---|---|---|
| `video_id` | text PK | YouTube video ID |
| `raw_title` | text | as published |
| `artist` | text null | parsed |
| `title` | text null | parsed song or album name |
| `kind` | text | `song` or `album` |
| `published_at` | timestamptz | |
| `thumbnail_url` | text | |
| `search_text` | text | normalized artist + title for matching |
| `parse_ok` | boolean | |
| `hidden` | boolean default false | manual exclusion (non-music videos, etc.) |
| `locked` | boolean default false | sync never overwrites parsed fields when true, so manual fixes survive |
| `removed_at` | timestamptz null | set when the video disappears from the channel |

Index for fuzzy matching: `pg_trgm` GIN index on `search_text`.

## Sync

- Route `GET /api/sync`, protected by Vercel's `CRON_SECRET` bearer header, scheduled daily in `vercel.json`.
- Walks the entire uploads playlist every run. At ~50 videos per API unit this costs tens of units a day, well inside quota, and it catches retitled and removed videos. *(Builder's call, settled in review.)*
- Upserts rows; skips parsed fields on `locked` rows. Videos no longer in the playlist get `removed_at` set and drop off the site.
- `npm run sync` runs the same sync locally for first setup.
- Calls `revalidatePath` for the home and catalog pages after inserting new rows.

## Search behavior

- Normalization (shared by sync and query): lowercase, strip accents, `&` → `and`, `ft.`/`featuring` → `feat`, drop punctuation, collapse whitespace. Featured artists stay in `search_text`, so searching a featured artist finds the video. Artist sort and grouping use the primary artist (text before `feat`/`&`/`,`). *(Builder's call, settled in review.)*
- When a song search has no match but the artist has other reactions (including album reactions that may contain the song), the "No" verdict says so and lists them.
- Query matches on trigram similarity plus substring on `search_text`; results ranked by similarity.
- Verdict:
  - **Yes**: a strong match (high similarity / contains all query words) → "Yes, reacted on {date}" with the video card(s).
  - **Possible matches**: weaker matches → shown as "Close matches" so near-misses aren't hidden.
  - **No**: nothing above threshold → clear "Not reacted to yet".
- Search is server-backed (route handler) with debounced input; the query is reflected in the URL (`?q=`) so results are shareable.

## Pages

- `/` — hero search with the verdict and results, a few headline stats (total reactions, artists, latest reaction), and the latest reactions.
- `/catalog` — full list with sort (artist A–Z, newest, oldest), filter (all / songs / albums), and a text filter; paginated server-side. URL holds state. Each row links to the YouTube video.
- Optional `/artist/[slug]` — all reactions for one artist (builder's call whether it earns its place).

## Corrections

- `npm run fix -- <videoId> --artist "…" --title "…" [--kind album] [--hide]` sets fields, recomputes `search_text` with the app's normalizer, and sets `locked = true`. Raw SQL stays possible but isn't required. *(Builder's call, settled in review.)*

## Abuse protection

- Search responses are cached at the edge by query. No rate limiting beyond Vercel's defaults for v1. *(Builder's call.)*

## Stack

- Next.js (App Router, TypeScript), Tailwind CSS, deployed on Vercel.
- `@neondatabase/serverless` with Drizzle ORM for schema and migrations.
- Visual design, palette, typography, components: decided via `ui-ux-pro-max` during planning.

## Left to the builder

- Exact similarity thresholds (tune against real data after backfill).
- Pagination size, caching durations.
- Whether to include the artist page.
- Basic metadata and an OG image; no custom domain or analytics for v1.
- Test scope: unit tests for title parsing and normalization at minimum.
