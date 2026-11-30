# Already Reacted?

A searchable index of every reaction video from [Double Take Reacts](https://www.youtube.com/@DoubleTakeJC). Search for a song, album or artist to see whether the channel has already reacted to it, or browse the full catalog by artist and date.

Fan-made and unofficial.

## How it works

- A daily Vercel Cron job calls `/api/sync`, which reads the channel's uploads playlist from the YouTube Data API and upserts every video into Postgres.
- Video titles in the form `Artist - Title | REACTION` are split into artist and title. Older titles written as `Title - Artist` are flipped when the right-hand name is an artist the channel has reacted to more than once. Titles with no separator are split when they start with such an artist (`Fall Out Boy-Light 'Em Up`). Titles mentioning "album" are tagged as album reactions.
- Videos whose titles can't be split are still searchable by their full title and appear in the catalog without an artist. `npm run fix` tidies them up; fixed rows are locked so the sync never overwrites them.

## Setup

1. Create a Postgres database. On Vercel, add **Neon** from the Marketplace (Storage tab); it sets `DATABASE_URL` for you.
2. Create a YouTube Data API v3 key in Google Cloud Console (APIs & Services → Credentials). Restrict it to the YouTube Data API.
3. Set environment variables (see `.env.example`):

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | Postgres connection string (use Neon's pooled URL) |
   | `YOUTUBE_API_KEY` | YouTube Data API key, server-side only |
   | `CRON_SECRET` | Any long random string; Vercel sends it to `/api/sync` |

4. Copy the variables into `.env.local`, then:

   ```bash
   npm install
   npm run db:migrate
   npm run sync
   npm run dev
   ```

`npm run sync` prints any titles it couldn't parse.

## Fixing entries

```bash
npm run fix -- <videoId> --artist "Tool" --title "Lateralus" --kind album
npm run fix -- <videoId> --hide
npm run fix -- <videoId> --show
```

Pages are cached for up to an hour and refreshed on every sync. To see a fix on the live site right away, trigger a sync (below).

## Deploying

Push to GitHub and import the repo in Vercel. Add the three environment variables, run `npm run db:migrate` against the production database once, and deploy. The cron schedule lives in `vercel.json` (daily at 09:00 UTC). To populate the site right away, run `npm run sync` locally against the production `DATABASE_URL`, or call the endpoint:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/sync
```

## Tests

Integration tests need a local Postgres database. Put its URL in `.env.test.local` as both `DATABASE_URL` and `TEST_DATABASE_URL`, then run `npm test`.
