import "server-only";
import { and, count, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { conceptImages, concepts, notes } from "@/db/schema";

// Anyone can sign in, so these keep one person from filling the database. Nobody should meet them in normal use.

const AN_HOUR = 300; // topics, and as many notes
const PHOTO_SPACE = 100 * 1024 * 1024;

/** Thrown when someone does too much at once. The API answers with its `code`. */
export class LimitError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** Stops someone, or a script with their sign-in, from adding hundreds of things at once. What was made offline says itself when it was created, so this goes by when it was last written. */
export async function checkPace(userId: string, table: typeof concepts | typeof notes) {
  const db = await getDb();
  const [recent] = await db.select({ total: count() }).from(table).where(and(eq(table.userId, userId), gt(table.updatedAt, new Date(Date.now() - 60 * 60 * 1000))));
  if (recent.total >= AN_HOUR) throw new LimitError("too-fast");
}

/** Whether someone has room for a photo of this many bytes. */
export async function hasPhotoSpace(userId: string, bytes: number) {
  const db = await getDb();
  const [used] = await db.select({ bytes: sql<number>`coalesce(sum(octet_length(${conceptImages.data})), 0)::float8` }).from(conceptImages).where(eq(conceptImages.userId, userId));
  return used.bytes + bytes <= PHOTO_SPACE;
}
