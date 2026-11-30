import { parseArgs } from "node:util";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const USAGE = 'Usage: npm run fix -- <videoId> [--artist "…"] [--title "…"] [--kind song|album] [--hide | --show]';

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      artist: { type: "string" },
      title: { type: "string" },
      kind: { type: "string" },
      hide: { type: "boolean" },
      show: { type: "boolean" },
    },
  });

  const [videoId] = positionals;
  if (!videoId) throw new Error(USAGE);
  if (values.kind && values.kind !== "song" && values.kind !== "album") {
    throw new Error("--kind must be song or album");
  }

  const { applyFix } = await import("../src/lib/fix");
  const { sql } = await import("../src/db");

  const row = await applyFix(videoId, {
    artist: values.artist,
    title: values.title,
    kind: values.kind as "song" | "album" | undefined,
    hidden: values.hide ? true : values.show ? false : undefined,
  });

  console.table([
    { videoId: row.videoId, artist: row.artist, title: row.title, kind: row.kind, hidden: row.hidden, visible: row.parseOk && !row.hidden },
  ]);
  await sql.end();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
