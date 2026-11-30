import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

async function main() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error("Set YOUTUBE_API_KEY in .env.local");

  const { fetchAllUploads } = await import("../src/lib/youtube");
  const { syncReactions } = await import("../src/lib/sync");
  const { sql } = await import("../src/db");

  const uploads = await fetchAllUploads(apiKey);
  const { inserted, updated, removed, unparsed } = await syncReactions(uploads);

  console.log(`Fetched ${uploads.length} uploads: ${inserted} new, ${updated} updated, ${removed} removed.`);
  if (unparsed.length > 0) {
    console.log(
      `\n${unparsed.length} titles couldn't be split into artist and title. They're searchable by full title;` +
        ` to tidy one up: npm run fix -- <videoId> --artist "…" --title "…"`,
    );
    console.table(unparsed.map(({ videoId, title }) => ({ videoId, title })));
  }

  await sql.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
