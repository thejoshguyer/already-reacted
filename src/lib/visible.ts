import { and, eq, isNull } from "drizzle-orm";
import { reactions } from "@/db";

export const visible = and(eq(reactions.parseOk, true), eq(reactions.hidden, false), isNull(reactions.removedAt));
