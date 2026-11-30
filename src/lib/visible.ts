import { and, eq, isNull, ne } from "drizzle-orm";
import { reactions } from "@/db";

export const visible = and(eq(reactions.hidden, false), isNull(reactions.removedAt), ne(reactions.searchText, ""));
