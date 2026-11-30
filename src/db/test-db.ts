import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, sql } from ".";

export const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

export async function resetDatabase() {
  await sql.unsafe("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
  await migrate(db, { migrationsFolder: "./drizzle" });
}
