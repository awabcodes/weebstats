import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getDb } from "./db";
import { DEMO, DEMO_RIVAL, demoList, demoRivalList } from "./demo";
import { profiles, reads, rivals, snapshots } from "./schema";
import { findProfile, findRival, listEntries, unpack } from "./sync";

/** The person a page is about: the labelled demo, or a connected MyAnimeList profile. */
export const load = cache(async (param: string) => {
  await connection();
  if (param === DEMO) return { name: DEMO, demo: true as const, list: demoList, lastSync: null };
  const db = getDb();
  const profile = findProfile(db, param);
  if (!profile) notFound();
  const log = db.select().from(reads).where(eq(reads.profileId, profile.id)).orderBy(desc(reads.id)).limit(50).all();
  return {
    name: profile.username,
    demo: false as const,
    profile,
    list: listEntries(db, profile.id),
    lastSync: log.find((r) => r.ok && r.reason === "sync")?.at ?? null,
    log,
  };
});

/** Both sides of a Comparison. */
export const loadVersus = cache(async (param: string, rivalParam: string) => {
  const me = await load(param);
  if (me.demo) {
    if (rivalParam !== DEMO_RIVAL) notFound();
    return { me, rival: { name: DEMO_RIVAL, list: demoRivalList, readAt: null } };
  }
  const found = findRival(getDb(), rivalParam);
  if (!found) notFound();
  return { me, rival: { name: found.username, list: unpack(found.payload), readAt: found.readAt } };
});

export const listRivals = () =>
  getDb().select({ name: rivals.username, readAt: rivals.readAt }).from(rivals).orderBy(desc(rivals.id)).all();

export async function connectedProfile() {
  await connection();
  return getDb().select().from(profiles).get() ?? null;
}

export const listSnapshots = (profileId: number) =>
  getDb()
    .select({ id: snapshots.id, takenAt: snapshots.takenAt, reason: snapshots.reason, entryCount: snapshots.entryCount })
    .from(snapshots).where(eq(snapshots.profileId, profileId)).orderBy(desc(snapshots.id)).all();
