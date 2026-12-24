import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export function openDb(file: string) {
  const client = new Database(file);
  client.pragma("journal_mode = WAL");
  client.pragma("foreign_keys = ON");
  const db = drizzle(client, { schema, casing: "snake_case" });
  migrate(db, { migrationsFolder: path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle") });
  return db;
}

export type Db = ReturnType<typeof openDb>;

// Kept on globalThis so dev reloads reuse one connection.
const store = globalThis as unknown as { weebstatsDb?: Db };

export function getDb(): Db {
  if (!store.weebstatsDb) {
    const dir = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "./data");
    mkdirSync(dir, { recursive: true });
    store.weebstatsDb = openDb(path.join(dir, "weebstats.db"));
  }
  return store.weebstatsDb;
}
