import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";

// With DATABASE_URL set (Neon), queries go to the cloud database.
// Without it, local development uses a file-based Postgres in ./.local-db
// so the app runs before any account exists.
type DB = ReturnType<typeof pgliteDrizzle<typeof schema>>;

const globalForDb = globalThis as { curioDb?: Promise<DB> };

async function createDb(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) return neonDrizzle(url, { schema }) as unknown as DB;
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is not set");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = pgliteDrizzle(new PGlite("./.local-db"), { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return db;
}

export function getDb(): Promise<DB> {
  return (globalForDb.curioDb ??= createDb());
}
