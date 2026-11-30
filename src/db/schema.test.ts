import { beforeAll, describe, expect, it } from "vitest";
import { sql } from ".";
import { hasTestDatabase, resetDatabase } from "./test-db";

describe.runIf(hasTestDatabase)("schema", () => {
  beforeAll(resetDatabase);

  it("installs pg_trgm", async () => {
    const rows = await sql`select extname from pg_extension`;
    expect(rows.map((r) => r.extname)).toContain("pg_trgm");
  });

  it("creates the trigram index", async () => {
    const rows = await sql`select indexname from pg_indexes where tablename = 'reactions'`;
    expect(rows.map((r) => r.indexname)).toContain("reactions_search_trgm");
  });
});
