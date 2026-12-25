import { afterEach, expect, test, vi } from "vitest";
import { openDb } from "./db";
import { toMalXml } from "./export";
import { readList } from "./mal";
import { profiles, reads, rivals, snapshots } from "./schema";
import { connect, findRival, listEntries, removeRival, runWeeklyBackups, saveRival, syncNow, unpack } from "./sync";
import { demoList } from "./demo";
import type { Entry } from "./types";

const DAY = 86_400_000;
const two = demoList.slice(0, 2);
const gives = (list: Entry[]) => async () => structuredClone(list);
const count = (db: ReturnType<typeof openDb>) => db.select().from(snapshots).all().length;

test("sync reports changes, and an unchanged list saves no new snapshot", async () => {
  const db = openDb(":memory:");
  const me = await connect(db, "someone", gives(two));
  expect(listEntries(db, me.id)).toEqual(two);
  expect(await syncNow(db, me, gives(two))).toEqual({ added: 0, updated: 0, removed: 0, saved: false });

  const mean = structuredClone(two);
  mean[0]!.anime.malScore = 1.23;
  expect(await syncNow(db, me, gives(mean))).toMatchObject({ updated: 0, saved: false });
  expect(listEntries(db, me.id)[0]!.anime.malScore).toBe(1.23);

  const next = [{ ...two[0]!, score: two[0]!.score === 3 ? 4 : 3 }, demoList[5]!];
  expect(await syncNow(db, me, gives(next))).toEqual({ added: 1, updated: 1, removed: 1, saved: true });
  expect(unpack(db.select().from(snapshots).all()[0]!.payload)).toEqual(two); // the removed show survives here
});

test("a failed or empty read keeps the saved list", async () => {
  const db = openDb(":memory:");
  const me = await connect(db, "someone", gives(two));
  await expect(syncNow(db, me, gives([]))).rejects.toThrow(/empty list/);
  await expect(syncNow(db, me, async () => { throw new Error("secret detail"); })).rejects.toThrow(/hasn't changed/);
  expect(listEntries(db, me.id)).toHaveLength(2);
  expect(count(db)).toBe(1);
  expect(db.select().from(reads).all().map((r) => r.ok)).toEqual([true, false, false]);
});

test("a failed first read leaves no profile behind", async () => {
  const db = openDb(":memory:");
  await expect(connect(db, "typo", async () => { throw new Error("no"); })).rejects.toThrow();
  expect((await connect(db, "someone", gives(two))).username).toBe("someone");
  await expect(connect(db, "other", gives(two))).rejects.toThrow(/already connected/);
});

test("weekly backup waits a week, leaves the statistics alone, and backs off after a failure", async () => {
  const db = openDb(":memory:");
  const me = await connect(db, "someone", gives(two));
  const reader = vi.fn(gives(demoList.slice(0, 3)));
  const at = (days: number) => new Date(Date.now() + days * DAY);

  await runWeeklyBackups(db, reader, at(6));
  expect(reader).not.toHaveBeenCalled();
  const broken = vi.fn(async () => { throw new Error("down"); });
  await runWeeklyBackups(db, broken, at(8));
  await runWeeklyBackups(db, broken, at(8.5));
  expect(broken).toHaveBeenCalledTimes(1);
  await runWeeklyBackups(db, reader, at(9.5));
  expect(count(db)).toBe(2);
  expect(listEntries(db, me.id)).toHaveLength(2);
});

test("a rival is one replaceable copy, apart from the connected profile", async () => {
  const db = openDb(":memory:");
  await connect(db, "someone", gives(two));
  await expect(saveRival(db, "SomeOne", gives(two))).rejects.toThrow(/That's you/);
  await expect(saveRival(db, "Rival", gives([]))).rejects.toThrow(/empty/);

  await saveRival(db, "Rival", gives([{ ...two[0]!, comments: "private", tags: ["x"] }]));
  expect(unpack(findRival(db, "rival")!.payload)[0]).toMatchObject({ comments: "", tags: [] });
  expect(await saveRival(db, "rival", gives(two))).toBe("Rival");
  await expect(saveRival(db, "rival", gives([]))).rejects.toThrow();
  expect(db.select().from(rivals).all()).toHaveLength(1);
  expect(unpack(findRival(db, "rival")!.payload)).toHaveLength(2);
  expect([db.select().from(profiles).all().length, count(db)]).toEqual([1, 1]);

  removeRival(db, "RIVAL");
  expect(findRival(db, "rival")).toBeUndefined();
});

test("export stays valid XML whatever people type", () => {
  const xml = toMalXml("me", [{ ...two[0]!, comments: "a ]]> b \u0001 & <c>", finishDate: "2024-05" }]);
  expect(xml).toContain("<![CDATA[a ]]]]><![CDATA[> b  & <c>]]>");
  expect(xml).toContain("<my_finish_date>2024-05-00</my_finish_date>");
});

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test("the MyAnimeList reader pages, retries, and explains a private list", async () => {
  vi.stubEnv("MAL_CLIENT_ID", "x");
  const node = (id: number) => ({ node: { id, title: `T${id}`, nsfw: "black" }, list_status: { status: "completed", finish_date: "2024-05" } });
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ data: [node(1)], paging: { next: "more" } }))
    .mockResolvedValueOnce(new Response("", { status: 503 }))
    .mockResolvedValueOnce(Response.json({ data: [node(1), node(2)], paging: {} }));
  vi.stubGlobal("fetch", fetch);
  const list = await readList("someone", { wait: 1 });
  expect(list.map((e) => e.anime.id)).toEqual([1, 2]);
  expect(list[0]).toMatchObject({ finishDate: "2024-05", score: 0, anime: { adult: true } });
  expect(String(fetch.mock.calls[2]![0])).toContain("offset=1000");

  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
  await expect(readList("someone")).rejects.toThrow(/probably private/);
  await expect(readList("../x")).rejects.toThrow(/valid/);
});
