import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Db } from "./db";
import { MalError, readList } from "./mal";
import { anime, entries, profiles, reads, rivals, snapshots } from "./schema";
import type { Entry } from "./types";

const DAY = 86_400_000;
type Reader = (username: string) => Promise<Entry[]>;
type Reason = "sync" | "weekly";

const pack = (list: Entry[]) => gzipSync(JSON.stringify(list));
export const unpack = (payload: Buffer) => JSON.parse(gunzipSync(payload).toString()) as Entry[];

/** Only what the person entered, so a changed community score is not a change to their List. */
const own = ({ anime: a, updatedAt: _, ...rest }: Entry) => JSON.stringify([a.id, rest]);
const hashList = (list: Entry[]) =>
  createHash("sha256").update(list.toSorted((a, b) => a.anime.id - b.anime.id).map(own).join("\n")).digest("hex");

export function listEntries(db: Db, profileId: number): Entry[] {
  return db
    .select()
    .from(entries)
    .innerJoin(anime, eq(entries.animeId, anime.id))
    .where(eq(entries.profileId, profileId))
    .all()
    .map(({ anime: a, entries: { profileId: _p, animeId: _a, ...e } }) => ({ anime: a, ...e }));
}

export const findProfile = (db: Db, username: string) =>
  db.select().from(profiles).where(sql`lower(${profiles.username}) = ${username.toLowerCase()}`).get();

const latestSnapshot = (db: Db, profileId: number) =>
  db.select({ hash: snapshots.hash, entryCount: snapshots.entryCount }).from(snapshots)
    .where(eq(snapshots.profileId, profileId)).orderBy(desc(snapshots.id)).get();

function store(db: Db, profileId: number, list: Entry[], reason: Reason, now: Date) {
  return db.transaction((tx) => {
    const hash = hashList(list);
    const previous = tx.select({ hash: snapshots.hash }).from(snapshots)
      .where(eq(snapshots.profileId, profileId)).orderBy(desc(snapshots.id)).get();
    const saved = previous?.hash !== hash;
    if (saved)
      tx.insert(snapshots).values({ profileId, takenAt: now, reason, hash, entryCount: list.length, payload: pack(list) }).run();

    const change = { added: 0, updated: 0, removed: 0 };
    if (reason === "sync") {
      const before = new Map(listEntries(tx as unknown as Db, profileId).map((e) => [e.anime.id, own(e)]));
      for (const e of list) {
        const old = before.get(e.anime.id);
        if (old === undefined) change.added++;
        else if (old !== own(e)) change.updated++;
        before.delete(e.anime.id);
      }
      change.removed = before.size;

      const { id: _, ...columns } = getTableColumns(anime);
      const set = Object.fromEntries(Object.keys(columns).map((k) => [k, sql.raw(`excluded.${k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`)]));
      tx.delete(entries).where(eq(entries.profileId, profileId)).run();
      for (const { anime: a, ...e } of list) {
        tx.insert(anime).values(a).onConflictDoUpdate({ target: anime.id, set }).run();
        tx.insert(entries).values({ ...e, profileId, animeId: a.id }).run();
      }
    }
    tx.insert(reads).values({ profileId, at: now, reason, ok: true, ...change }).run();
    return { ...change, saved };
  });
}

const running = new Set<number>();

async function read(db: Db, profile: { id: number; username: string }, reason: Reason, reader: Reader, now: Date) {
  if (running.has(profile.id)) throw new MalError("A sync is already running.");
  running.add(profile.id);
  try {
    const list = await reader(profile.username);
    const last = latestSnapshot(db, profile.id);
    if (list.length === 0 && last && last.entryCount > 0)
      throw new MalError("MyAnimeList returned an empty list, so weebstats kept your saved data.");
    return store(db, profile.id, list, reason, now);
  } catch (e) {
    const error = e instanceof MalError ? e.message : "Something went wrong while saving. Your saved data hasn't changed.";
    if (!(e instanceof MalError)) console.error(e);
    db.insert(reads).values({ profileId: profile.id, at: now, reason, ok: false, error }).run();
    throw new MalError(error);
  } finally {
    running.delete(profile.id);
  }
}

/** Reads the List first, so a typo or a private list never leaves a half-made profile behind. */
export async function connect(db: Db, username: string, reader: Reader = readList) {
  const found = findProfile(db, username);
  if (found) return found;
  if (db.select().from(profiles).get()) throw new MalError("This install is already connected to a MyAnimeList profile.");
  const list = await reader(username);
  const profile = db.insert(profiles).values({ username, createdAt: new Date() }).returning().get();
  store(db, profile.id, list, "sync", new Date());
  return profile;
}

export const syncNow = (db: Db, profile: { id: number; username: string }, reader: Reader = readList) =>
  read(db, profile, "sync", reader, new Date());

export const findRival = (db: Db, username: string) =>
  db.select().from(rivals).where(sql`lower(${rivals.username}) = ${username.toLowerCase()}`).get();

/** Reads a Rival's List and keeps it in place of any earlier copy. A failed read changes nothing. */
export async function saveRival(db: Db, username: string, reader: Reader = readList) {
  if (findProfile(db, username)) throw new MalError("That's you. Pick someone else to compare with.");
  const list = await reader(username);
  if (!list.length) throw new MalError("That anime list is empty, so there's nothing to compare.");
  const copy = { readAt: new Date(), payload: pack(list.map((e) => ({ ...e, tags: [], comments: "" }))) };
  const found = findRival(db, username);
  if (found) db.update(rivals).set(copy).where(eq(rivals.id, found.id)).run();
  else db.insert(rivals).values({ username, ...copy }).run();
  return found?.username ?? username;
}

export const removeRival = (db: Db, username: string) => {
  const found = findRival(db, username);
  if (found) db.delete(rivals).where(eq(rivals.id, found.id)).run();
};

/**
 * Saves a Snapshot for every profile whose List has not been read for a week.
 * Statistics on screen are left alone. After a failure, waits a day before trying again.
 */
export async function runWeeklyBackups(db: Db, reader: Reader = readList, now = new Date()) {
  for (const profile of db.select().from(profiles).all()) {
    const last = (ok?: boolean) =>
      db.select({ at: reads.at }).from(reads)
        .where(and(eq(reads.profileId, profile.id), ok === undefined ? undefined : eq(reads.ok, ok)))
        .orderBy(desc(reads.id)).get()?.at.getTime() ?? 0;
    if (now.getTime() - last(true) < 7 * DAY || now.getTime() - last() < DAY) continue;
    await read(db, profile, "weekly", reader, now).catch(() => {}); // already logged in `reads`
  }
}
