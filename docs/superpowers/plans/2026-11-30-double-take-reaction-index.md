# Double Take Reaction Index Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public, fan-made Next.js site on Vercel that answers "has Double Take Reacts reacted to this?" and lets people browse every reaction by artist and date, backed by Postgres synced daily from YouTube.

**Architecture:** Pure title-parsing and normalization functions feed a sync job that reads the channel's uploads playlist through the YouTube Data API and upserts into a `reactions` table. Server components and one route handler query Postgres (trigram search) for the verdict and the catalog. A daily Vercel Cron hits the sync route and revalidates pages.

**Tech Stack:** Next.js 15 (App Router, TypeScript, `src/`), Tailwind CSS v4, Drizzle ORM + `postgres` (postgres.js) driver, Postgres with `pg_trgm`, Vitest, `@phosphor-icons/react`, `tsx` for scripts.

**Spec:** `docs/superpowers/specs/2026-11-30-double-take-reaction-index-design.md`
**Design system:** `design-system/reaction-index/MASTER.md` (read the "Project Decisions" section before any UI task)

## Global Constraints

- Channel ID `UCBg9HKuLAop7g5aNKFCn1mg`; uploads playlist `UUBg9HKuLAop7g5aNKFCn1mg`.
- Env: `DATABASE_URL`, `YOUTUBE_API_KEY`, `CRON_SECRET`. The YouTube key is never sent to the client.
- Driver is `postgres` (postgres.js), not `@neondatabase/serverless`: it works with both Neon's pooled URL on Vercel and a local Postgres for development and tests. *(Builder's call, deviates from spec's stack line only.)*
- Fan-made identity: site name **"Already Reacted?"**; footer text exactly `Unofficial index of Double Take Reacts. Not affiliated with the channel.` linking to `https://www.youtube.com/@DoubleTakeJC`. No channel logo or artwork.
- Code style: no explanatory comments unless a line is genuinely non-obvious; no leftover scaffold content (default Next.js page, SVGs, README boilerplate).
- All UI follows `design-system/reaction-index/MASTER.md`; any new UI question is answered with `python3 ~/.claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <ux|style|typography>` before inventing an answer.
- Rows with `hidden = true`, `parse_ok = false`, or `removed_at IS NOT NULL` never appear on the public site.

## Review Focus

- Titles with HTML entities (`Jojo Mayer &amp; Nerve - Jabon | REACTION`) must store `Jojo Mayer & Nerve`. Pinned in Task 2.
- A search with different case/punctuation/accents/`&` vs `and` (`"beyonce"` vs `Beyoncé`, `"guns and roses"` vs `Guns N' Roses` is NOT required, but `"jojo mayer and nerve"` vs `Jojo Mayer & Nerve` is) must still say "Yes". Pinned in Task 2 and Task 5.
- An empty or whitespace-only query must not hit the database or show a "No" verdict. Pinned in Task 5.
- Manual fixes (`locked = true`) must survive the next sync. Pinned in Task 4.
- Catalog URL params with garbage values (`?sort=foo&page=-3&kind=x`) must fall back to defaults, not error. Pinned in Task 6.

---

### Task 1: Project scaffold and tooling

**Files:**
- Create: Next.js app at repo root (`src/app`, `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`), `vitest.config.ts`, `.env.example`, `.gitignore`
- Delete: scaffold leftovers (`public/*.svg`, default page content)

- [ ] **Step 1:** `git init`, then `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack` (accept existing `docs/` and `design-system/`).
- [ ] **Step 2:** Install: `npm i drizzle-orm postgres @phosphor-icons/react` and `npm i -D drizzle-kit vitest tsx dotenv`.
- [ ] **Step 3:** Add scripts to `package.json`: `"test": "vitest run"`, `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`, `"sync": "tsx scripts/sync.ts"`, `"fix": "tsx scripts/fix.ts"`.
- [ ] **Step 4:** `.env.example` lists the three env vars with empty values; `.gitignore` covers `.env*` except `.env.example`.
- [ ] **Step 5:** Replace `src/app/page.tsx` with a placeholder `<main>` and clear `globals.css` to just `@import "tailwindcss";`. Remove `public/*.svg`.
- [ ] **Step 6:** Run `npm run build` → succeeds. Run `npm test` → "No test files found" (exit allowed via `passWithNoTests: true` in `vitest.config.ts`).
- [ ] **Step 7:** Commit `chore: scaffold next app`.

### Task 2: Title parsing and search normalization

**Files:**
- Create: `src/lib/normalize.ts`, `src/lib/parse-title.ts`
- Test: `src/lib/normalize.test.ts`, `src/lib/parse-title.test.ts`

**Interfaces:**
- Produces: `normalize(input: string): string`; `primaryArtist(artist: string): string`; `type ParsedTitle = { artist: string | null; title: string | null; kind: "song" | "album"; isReaction: boolean; parseOk: boolean }`; `parseTitle(raw: string): ParsedTitle`; `decodeEntities(s: string): string`.

- [ ] **Step 1: Write failing tests**

```ts
// normalize.test.ts
expect(normalize("Beyoncé")).toBe("beyonce");
expect(normalize("Jojo Mayer & Nerve")).toBe("jojo mayer and nerve");
expect(normalize("Song (ft. Drake)")).toBe("song feat drake");
expect(normalize("Song featuring Drake")).toBe("song feat drake");
expect(normalize("  Oh,   the Irony! ")).toBe("oh the irony");
expect(normalize("Ain't No Love")).toBe("aint no love");
expect(primaryArtist("Jay-Z feat. Kanye West")).toBe("Jay-Z");
expect(primaryArtist("Jojo Mayer & Nerve")).toBe("Jojo Mayer");
expect(primaryArtist("Tyler, The Creator")).toBe("Tyler, The Creator");

// parse-title.test.ts
expect(parseTitle("Nothing but Thieves - Stray Dogs | REACTION")).toEqual({ artist: "Nothing but Thieves", title: "Stray Dogs", kind: "song", isReaction: true, parseOk: true });
expect(parseTitle("Jojo Mayer &amp; Nerve - Jabon | REACTION").artist).toBe("Jojo Mayer & Nerve");
expect(parseTitle("Oh, the Irony - Not My Chair, Not My Problem | REACTION").title).toBe("Not My Chair, Not My Problem");
expect(parseTitle("Artist - Song - Live | REACTION").title).toBe("Song - Live");
expect(parseTitle("Jay-Z - 99 Problems (Reaction)").artist).toBe("Jay-Z");
expect(parseTitle("Tool - Lateralus FULL ALBUM REACTION").kind).toBe("album");
expect(parseTitle("Linkin Park - Hybrid Theory | Album Reaction")).toMatchObject({ kind: "album", title: "Hybrid Theory" });
expect(parseTitle("Q&A livestream")).toMatchObject({ isReaction: false, parseOk: false, artist: null });
expect(parseTitle("Reacting to your comments | REACTION")).toMatchObject({ isReaction: true, parseOk: false });
```

- [ ] **Step 2:** Run `npx vitest run src/lib` → FAIL (modules missing).
- [ ] **Step 3: Implement.** `normalize`: NFKD + strip combining marks, lowercase, `&`→` and `, `\b(ft|feat|featuring)\.?\b`→`feat`, drop apostrophes, other non-alphanumerics → space, collapse spaces, trim. `primaryArtist`: cut at first ` feat`, ` ft.`, ` featuring`, ` & `, ` x `, ` and ` (case-insensitive); keep commas (band names use them). `parseTitle`: decode entities (`&amp; &quot; &#39; &lt; &gt;` and numeric), `isReaction = /reaction/i`, album when `/\b(full\s+)?album\b/i`, strip trailing markers with `/\s*[|\-–(\[]*\s*(full\s+)?(album\s+)?reaction[)\]]?\s*$/i` then any trailing `| ` / `FULL ALBUM`, split on first `" - "`; `parseOk` requires reaction + both sides non-empty.
- [ ] **Step 4:** Run `npx vitest run src/lib` → PASS.
- [ ] **Step 5:** Commit `feat: parse reaction titles and normalize search text`.

### Task 3: Database schema and connection

**Files:**
- Create: `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, `drizzle/` (generated), `drizzle/0000_*` plus a hand-written `drizzle/0001_trgm.sql` migration
- Test: `src/db/schema.test.ts` (integration, uses `TEST_DATABASE_URL`, skipped when unset)

**Interfaces:**
- Produces: `reactions` Drizzle table with columns exactly as the spec's data model plus `artist_sort text` (lowercased `primaryArtist`) and `updated_at timestamptz default now()`; `db` (Drizzle instance) and `sql` (postgres.js client) from `@/db`; `type Reaction = typeof reactions.$inferSelect`.

- [ ] **Step 1:** Write `schema.test.ts`: after migrating a fresh database, `select extname from pg_extension` includes `pg_trgm`, and an index named `reactions_search_trgm` exists.
- [ ] **Step 2:** Create local test DB (`createdb reaction_index_test`), set `TEST_DATABASE_URL` in `.env.test.local`, run test → FAIL.
- [ ] **Step 3:** Define schema; indexes: GIN `gin_trgm_ops` on `search_text` (`reactions_search_trgm`), btree on `(artist_sort, published_at)` and on `published_at`. `0001_trgm.sql` creates the extension before the index (order migrations so the extension exists first). `src/db/index.ts` creates the client with `prepare: false` (Neon pooler compatibility).
- [ ] **Step 4:** `npm run db:migrate` against the test DB; run test → PASS.
- [ ] **Step 5:** Commit `feat: add reactions schema`.

### Task 4: YouTube sync

**Files:**
- Create: `src/lib/youtube.ts`, `src/lib/sync.ts`, `src/app/api/sync/route.ts`, `scripts/sync.ts`, `vercel.json`
- Test: `src/lib/sync.test.ts` (integration against test DB, `fetch` stubbed with `vi.stubGlobal`)

**Interfaces:**
- Consumes: `parseTitle`, `normalize`, `primaryArtist` (Task 2); `db`, `reactions` (Task 3).
- Produces: `type Upload = { videoId: string; title: string; publishedAt: string; thumbnailUrl: string }`; `fetchAllUploads(apiKey: string): Promise<Upload[]>`; `syncReactions(uploads: Upload[]): Promise<{ inserted: number; updated: number; removed: number; unparsed: Upload[] }>`.

- [ ] **Step 1: Failing tests**
  - `fetchAllUploads` follows `nextPageToken` across two stubbed pages and returns all items; uses `playlistId=UUBg9HKuLAop7g5aNKFCn1mg`, `maxResults=50`, `part=snippet`; skips items whose title is `Private video` or `Deleted video`; picks the `medium` thumbnail URL.
  - `syncReactions` on an empty table inserts parsed rows with `search_text = normalize(artist + " " + title)` and returns `inserted` count.
  - Running it again with a changed title updates `artist`/`title` for unlocked rows.
  - A row with `locked = true` keeps its `artist`, `title`, `kind`, `search_text` after a sync with a different title, but `raw_title` updates.
  - A video missing from the upload list gets `removed_at` set; reappearing clears it.
  - Unparsed uploads are returned in `unparsed` and stored with `parse_ok = false`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Upsert with `onConflictDoUpdate` keyed on `video_id`; parsed fields use `CASE WHEN reactions.locked THEN reactions.<col> ELSE excluded.<col> END`. Removal: `update … set removed_at = now() where video_id <> all($ids) and removed_at is null`, guarded so an empty upload list never marks everything removed.
- [ ] **Step 4:** Route `GET /api/sync`: returns 401 unless `Authorization: Bearer ${CRON_SECRET}`; runs fetch + sync; `revalidatePath("/")` and `revalidatePath("/catalog")`; responds with the counts JSON. `export const maxDuration = 60`.
- [ ] **Step 5:** `scripts/sync.ts` loads `.env.local` via `dotenv`, runs the same functions, prints counts and a table of unparsed rows (`videoId`, raw title). `vercel.json`: `{ "crons": [{ "path": "/api/sync", "schedule": "0 9 * * *" }] }`.
- [ ] **Step 6:** Run tests → PASS. Commit `feat: sync reactions from youtube`.

### Task 5: Search and verdict

**Files:**
- Create: `src/lib/search.ts`, `src/app/api/search/route.ts`
- Test: `src/lib/search.test.ts` (pure verdict tests + integration tests against test DB)

**Interfaces:**
- Consumes: `normalize` (Task 2); `db`, `Reaction` (Task 3).
- Produces: `type SearchHit = Pick<Reaction, "videoId" | "artist" | "title" | "kind" | "publishedAt" | "thumbnailUrl"> & { score: number }`; `type Verdict = { status: "empty" } | { status: "yes"; matches: SearchHit[]; close: SearchHit[] } | { status: "close"; close: SearchHit[] } | { status: "no"; sameArtist: SearchHit[] }`; `searchReactions(query: string): Promise<Verdict>`; `classify(normalizedQuery: string, hits: (SearchHit & { searchText: string })[]): { matches: SearchHit[]; close: SearchHit[] }` (pure, exported for tests).

- [ ] **Step 1: Failing tests**
  - `searchReactions("   ")` → `{ status: "empty" }` and issues no query (spy on `db`).
  - Seeded row `Jojo Mayer & Nerve - Jabon`: `"jojo mayer and nerve jabon"` → `yes`; `"JABON"` → `yes`.
  - Seeded `Elliott Smith - Miss Misery`: `"miss misry"` (typo) → `close` with that row.
  - `"elliott smith between the bars"` → `no` with `sameArtist` containing Miss Misery.
  - Hidden, unparsed or removed rows never appear in any bucket.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Query: `where parse_ok and not hidden and removed_at is null and (search_text % $q or search_text like '%' || $q || '%' or word_similarity($q, search_text) > 0.4)` ordered by `greatest(similarity, word_similarity)` desc, limit 20. `classify`: a hit is a **match** when every query token appears in its `search_text` token set, else **close** when score ≥ 0.45 (tune after real backfill, per spec). When nothing qualifies, look up up to 8 rows whose `artist_sort` equals the `primaryArtist` of the best-scoring hit or whose `search_text` starts with the first two query tokens.
- [ ] **Step 4:** `GET /api/search?q=` returns the verdict JSON with `Cache-Control: public, s-maxage=300, stale-while-revalidate=86400`.
- [ ] **Step 5:** Run → PASS. Commit `feat: search reactions with verdict`.

### Task 6: Catalog and stats queries

**Files:**
- Create: `src/lib/catalog.ts`
- Test: `src/lib/catalog.test.ts`

**Interfaces:**
- Produces: `type CatalogParams = { sort: "artist" | "newest" | "oldest"; kind: "all" | "song" | "album"; q: string; page: number }`; `parseCatalogParams(sp: Record<string, string | string[] | undefined>): CatalogParams`; `getCatalog(p: CatalogParams): Promise<{ rows: Reaction[]; total: number; pageCount: number }>` (page size 50); `getStats(): Promise<{ reactions: number; artists: number; latest: Reaction | null }>`; `getLatest(limit: number): Promise<Reaction[]>`.

- [ ] **Step 1: Failing tests**
  - `parseCatalogParams({ sort: "foo", page: "-3", kind: "x" })` → `{ sort: "newest", kind: "all", q: "", page: 1 }`; `page: "2.7"` → 2; array values use the first item.
  - `getCatalog` sort `artist` orders by `artist_sort`, then `published_at` desc; `kind: "album"` filters; `q` filters with `search_text like`; public-visibility rules apply; `pageCount` is correct for 120 seeded rows.
  - `getStats` counts distinct `artist_sort` among visible rows.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: catalog and stats queries`.

### Task 7: Manual fix CLI

**Files:**
- Create: `scripts/fix.ts`, `src/lib/fix.ts`
- Test: `src/lib/fix.test.ts`

**Interfaces:**
- Produces: `applyFix(videoId: string, patch: { artist?: string; title?: string; kind?: "song" | "album"; hidden?: boolean }): Promise<Reaction>` — sets fields, recomputes `search_text` and `artist_sort`, sets `parse_ok = true` when artist and title are present, sets `locked = true`; throws `Unknown video <id>` for missing rows.

- [ ] **Step 1:** Tests for each behavior above, plus `--hide` alone on an unparsed row keeps `parse_ok = false`.
- [ ] **Step 2–4:** Fail, implement (CLI parses `<videoId> --artist … --title … --kind album --hide` with `node:util` `parseArgs`, prints the updated row), pass.
- [ ] **Step 5:** Commit `feat: add fix command for manual corrections`.

### Task 8: Layout, tokens and shell

**Files:**
- Modify: `src/app/layout.tsx`, `src/app/globals.css`
- Create: `src/components/site-header.tsx`, `src/components/site-footer.tsx`, `src/app/opengraph-image.tsx`, `src/app/icon.svg`

- [ ] **Step 1:** Re-read `design-system/reaction-index/MASTER.md`. In `globals.css` define light/dark tokens from it via `@theme` (`--color-bg`, `--color-surface`, `--color-fg`, `--color-muted-fg`, `--color-border`, `--color-accent`, `--color-accent-fg`, `--color-yes`, `--color-close`) switched by `prefers-color-scheme`; set `--font-heading`/`--font-body` from `next/font/google` (Space Grotesk, DM Sans, `display: "swap"`).
- [ ] **Step 2:** Layout: skip link to `#main`, header with site name "Already Reacted?" and nav (Search `/`, Catalog `/catalog`) with active state, `max-w-5xl` container, footer with the exact unofficial text and channel link. Metadata title template `%s · Already Reacted?`, description `Search every Double Take Reacts reaction video.`
- [ ] **Step 3:** OG image: site name and tagline on the dark surface using the same fonts. Icon: simple monogram SVG in accent color (no channel artwork).
- [ ] **Step 4:** `npm run build` passes; `npm run lint` clean. Commit `feat: site shell and design tokens`.

### Task 9: Home page — search and verdict

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/search-box.tsx` (client), `src/components/verdict.tsx`, `src/components/reaction-card.tsx`, `src/components/stats-strip.tsx`

**Interfaces:**
- Consumes: `searchReactions`, `Verdict` (Task 5); `getStats`, `getLatest` (Task 6).

- [ ] **Step 1:** Run `python3 ~/.claude/skills/ui-ux-pro-max/scripts/search.py "search hero verdict result card" --domain ux` and `"loading skeleton" --domain ux`; apply results.
- [ ] **Step 2:** Page is a server component reading `searchParams.q`; renders `<h1>Has Double Take reacted to it?</h1>`, the `SearchBox`, the `Verdict` for `q`, then `StatsStrip` and "Latest reactions" (12 cards). `revalidate = 3600`.
- [ ] **Step 3:** `SearchBox`: visible label "Song, album or artist", 48px input, Phosphor `MagnifyingGlass`, clear button with `aria-label="Clear search"`, updates `?q=` with `router.replace` debounced 250ms inside `useTransition`; shows skeleton verdict while pending; Enter submits immediately.
- [ ] **Step 4:** `Verdict` copy exactly: yes → "Yes, reacted" + "on {Mon D, YYYY}" with the matching cards; close → "Not an exact match" + "Did you mean one of these?"; no → "Not reacted to yet" + (if `sameArtist`) "They have reacted to {n} other {artist} {video|videos}:"; empty → nothing. Region uses `aria-live="polite"`. Icons per MASTER.
- [ ] **Step 5:** `ReactionCard`: 16:9 `next/image` thumbnail (`i.ytimg.com` in `images.remotePatterns`, lazy), artist, title, kind badge for albums, date in `tabular-nums`; whole card links to `https://www.youtube.com/watch?v={id}` in a new tab with visible focus ring.
- [ ] **Step 6:** Build passes. Commit `feat: home search with verdict`.

### Task 10: Catalog page

**Files:**
- Create: `src/app/catalog/page.tsx`, `src/components/catalog-controls.tsx` (client), `src/components/catalog-table.tsx`, `src/components/pagination.tsx`

**Interfaces:**
- Consumes: `parseCatalogParams`, `getCatalog` (Task 6); `ReactionCard` (Task 9) for the mobile layout.

- [ ] **Step 1:** `python3 ~/.claude/skills/ui-ux-pro-max/scripts/search.py "data table sort filter pagination responsive" --domain ux`; apply results.
- [ ] **Step 2:** Controls: filter input (label "Filter"), segmented kind filter (All / Songs / Albums), sort select (Artist A–Z, Newest, Oldest); all state in URL, page resets to 1 on change.
- [ ] **Step 3:** ≥768px: table with columns Artist, Title, Type, Date; Artist and Date headers are sort buttons with `aria-sort`. <768px: stacked rows without thumbnails (artist, title, date). Grouped artist headings are not needed.
- [ ] **Step 4:** Pagination with Previous/Next and "Page X of Y", links preserve params; empty state "No reactions match these filters." with a "Clear filters" link.
- [ ] **Step 5:** Build passes. Commit `feat: browsable catalog`.

### Task 11: Local end-to-end verification and deploy prep

**Files:**
- Create: `README.md` (setup: Neon via Vercel Marketplace, YouTube key, env vars, `npm run db:migrate`, `npm run sync`, `npm run fix`)

- [ ] **Step 1:** With a local database and a real `YOUTUBE_API_KEY` (if the user has supplied one; otherwise seed ~40 rows from the titles in the spec via a throwaway SQL insert), run migrations and `npm run sync`; check the unparsed report.
- [ ] **Step 2:** `npm run dev`; in the browser verify at 375px, 768px and 1440px, light and dark: search yes / close / no / empty states, `?q=` deep link, catalog sorting, filters, pagination, keyboard tab order and focus rings, reduced motion.
- [ ] **Step 3:** Run the ui-ux-pro-max pre-delivery checklist from MASTER.md; fix anything failing.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build` all pass. Commit `docs: setup and deploy instructions`.
