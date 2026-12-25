import { blob, index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Season, Status } from "./types";

export const profiles = sqliteTable("profiles", {
  id: integer().primaryKey(),
  username: text().notNull().unique(),
  createdAt: integer({ mode: "timestamp" }).notNull(),
});

export const anime = sqliteTable("anime", {
  id: integer().primaryKey(), // MyAnimeList id
  title: text().notNull(),
  titleEnglish: text(),
  picture: text(),
  format: text().notNull(),
  source: text(),
  episodes: integer().notNull(),
  episodeSeconds: integer().notNull(),
  season: text().$type<Season>(),
  releaseYear: integer(),
  malScore: real(),
  adult: integer({ mode: "boolean" }).notNull(),
  genres: text({ mode: "json" }).$type<string[]>().notNull(),
  studios: text({ mode: "json" }).$type<string[]>().notNull(),
});

export const entries = sqliteTable(
  "entries",
  {
    profileId: integer().notNull().references(() => profiles.id, { onDelete: "cascade" }),
    animeId: integer().notNull().references(() => anime.id),
    status: text().$type<Status>().notNull(),
    score: integer().notNull(),
    progress: integer().notNull(),
    rewatching: integer({ mode: "boolean" }).notNull(),
    rewatches: integer().notNull(),
    startDate: text(),
    finishDate: text(),
    tags: text({ mode: "json" }).$type<string[]>().notNull(),
    comments: text().notNull(),
    updatedAt: text(),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.animeId] })],
);

/** Only ever inserted: no code updates or deletes a Snapshot. */
export const snapshots = sqliteTable(
  "snapshots",
  {
    id: integer().primaryKey(),
    profileId: integer().notNull().references(() => profiles.id),
    takenAt: integer({ mode: "timestamp" }).notNull(),
    reason: text().$type<"sync" | "weekly">().notNull(),
    hash: text().notNull(),
    entryCount: integer().notNull(),
    payload: blob({ mode: "buffer" }).notNull(), // gzipped JSON Entry[]
  },
  (t) => [index("snapshots_profile").on(t.profileId, t.takenAt)],
);

/** Only the latest copy of each Rival's List. Never backed up, and kept apart from `profiles`. */
export const rivals = sqliteTable("rivals", {
  id: integer().primaryKey(),
  username: text().notNull().unique(),
  readAt: integer({ mode: "timestamp" }).notNull(),
  payload: blob({ mode: "buffer" }).notNull(), // gzipped JSON Entry[], without tags or comments
});

export const reads = sqliteTable(
  "reads",
  {
    id: integer().primaryKey(),
    profileId: integer().notNull().references(() => profiles.id),
    at: integer({ mode: "timestamp" }).notNull(),
    reason: text().$type<"sync" | "weekly">().notNull(),
    ok: integer({ mode: "boolean" }).notNull(),
    added: integer().notNull().default(0),
    updated: integer().notNull().default(0),
    removed: integer().notNull().default(0),
    error: text(),
  },
  (t) => [index("reads_profile").on(t.profileId, t.at)],
);
