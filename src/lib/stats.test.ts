import { expect, test } from "vitest";
import { demoList } from "./demo";
import { allTimePersonality, bestRated, byGenre, byTheme, byYear, compare, isUndated, personality, replay, totals, versusMal } from "./stats";
import type { Anime, Entry } from "./types";

let id = 0;
const entry = (e: Partial<Omit<Entry, "anime">> = {}, a: Partial<Anime> = {}): Entry => ({
  anime: {
    id: ++id, title: `Anime ${id}`, titleEnglish: null, picture: null, format: "tv", source: null, episodes: 12,
    episodeSeconds: 1200, season: "fall", releaseYear: 2020, malScore: 7, adult: false, genres: ["Drama"], studios: ["S"], ...a,
  },
  status: "completed", score: 0, progress: 12, rewatching: false, rewatches: 0, startDate: null, finishDate: null,
  tags: [], comments: "", updatedAt: "2026-05-05T00:00:00Z", ...e,
});

test("a show spanning New Year counts entirely in the year it was finished", () => {
  const list = [entry({ startDate: "2025-12-01", finishDate: "2026-01-10", progress: 24 }, { episodes: 24 })];
  expect(replay(list, 2025).episodes).toBe(0);
  expect(replay(list, 2025).started).toBe(0);
  expect(replay(list, 2026).episodes).toBe(24);
});

test("undated entries count all-time, never in a year, and 'last updated' is ignored", () => {
  const list = [entry(), entry({ finishDate: "2026" })];
  expect(list.map(isUndated)).toEqual([true, false]);
  expect(totals(list).episodes).toBe(24);
  expect(replay(list, 2026)).toMatchObject({ count: 1, undated: 1 });
  expect(replay(list, 2026).months.every((m) => m === 0)).toBe(true); // year known, month not
});

test("unfinished shows appear as started and add no time to the year", () => {
  const list = [entry({ status: "watching", progress: 5, startDate: "2026-03-01" })];
  expect(replay(list, 2026)).toMatchObject({ started: 1, count: 0, seconds: 0 });
  expect(totals(list).episodes).toBe(5);
});

test("rewatches only count all-time", () => {
  const list = [entry({ rewatches: 2, finishDate: "2026-01-01" }), entry({ rewatching: true, progress: 3 })];
  expect(totals(list, { rewatches: true }).episodes).toBe(36 + 15);
  expect(replay(list, 2026).episodes).toBe(12);
});

test("unknown episode length adds no time and is reported; unscored entries don't drag the average", () => {
  const t = totals([entry({ score: 8 }), entry({}, { episodeSeconds: 0 })]);
  expect(t).toMatchObject({ seconds: 12 * 1200, untimed: 1, score: 8, scored: 1 });
});

test("empty years are kept so gaps stay visible", () => {
  const years = byYear([entry({ finishDate: "2022-01-01" }), entry({ finishDate: "2024-01-01" })]);
  expect(years.map((y) => [y.year, y.count])).toEqual([[2022, 1], [2023, 0], [2024, 1]]);
  expect(byYear([entry()])).toEqual([]);
});

test("best-rated genre needs enough scored shows", () => {
  const list = [entry({ score: 10 }, { genres: ["Sports"] }), ...Array.from({ length: 5 }, () => entry({ score: 7 }))];
  expect(bestRated(byGenre(list)).map((g) => g.name)).toEqual(["Drama"]);
});

test("score gap only uses shows with both scores", () => {
  expect(versusMal([entry({ score: 9 }), entry({ score: 1 }, { malScore: null }), entry()])).toMatchObject({ count: 1, gap: 2 });
});

test("personality needs ten finished shows and explains itself", () => {
  const nine = Array.from({ length: 9 }, () => entry());
  expect(personality(nine, 0)).toBeNull();
  expect(personality([...nine, entry()], 0)?.why).toMatch(/100%/);
  const mixed = Array.from({ length: 12 }, (_, i) => entry({}, { genres: i % 2 ? ["Drama"] : ["Action"] }));
  expect(personality(mixed, 12)?.name).toBe("The All-Rounder");
});

test("the demo has enough in it to show every section", () => {
  expect(allTimePersonality(demoList)).not.toBeNull();
  expect(byYear(demoList).length).toBeGreaterThan(5);
  expect(new Set(demoList.map((e) => e.anime.title)).size).toBe(demoList.length);
});

test("adult titles count in the numbers but never appear by name unless asked", () => {
  const list = [entry({ score: 10, finishDate: "2026-02-02" }, { adult: true, genres: ["Hentai"], studios: ["X"] }), entry({ score: 5, finishDate: "2026-02-03" })];
  const r = replay(list, 2026);
  expect(r.count).toBe(2);
  expect(JSON.stringify(r)).not.toMatch(/Hentai|"X"/);
  expect(r.favourites).toHaveLength(1);
  expect(replay(list, 2026, { adult: true }).favourites).toHaveLength(2);
});

test("themes and award tags are kept out of genres", () => {
  const list = [entry({}, { genres: ["Drama", "School", "Award Winning"] })];
  expect(byGenre(list).map((g) => g.name)).toEqual(["Drama"]);
  expect(byTheme(list).map((g) => g.name)).toEqual(["School"]);
});

test("taste match compares rankings, so a harsh scorer can still match", () => {
  const anime = Array.from({ length: 10 }, () => entry().anime);
  const scored = (f: (i: number) => number) => anime.map((a, i) => ({ ...entry({ score: f(i) }), anime: a }));
  const me = scored((i) => 1 + i);
  expect(compare(me, scored((i) => Math.ceil((i + 1) / 2))).match).toBe(100);
  expect(compare(me, scored((i) => 10 - i)).match).toBe(0);
  expect(compare(me, scored(() => 10)).match).toBeNull(); // nothing but ties
  expect(compare(me.slice(1), me)).toMatchObject({ match: null, scored: 9 });
});

test("a comparison sorts shared and unshared shows into the right sections", () => {
  const on = (a: Anime, e: Partial<Omit<Entry, "anime">>) => ({ ...entry(e), anime: a });
  const [fight, love, ending, planned, theirsOnly, adult] = Array.from({ length: 6 }, (_, i) => entry({}, { adult: i === 5, genres: i ? ["Drama"] : ["Action"] }).anime) as [Anime, Anime, Anime, Anime, Anime, Anime];
  const me = [on(fight, { score: 9 }), on(love, { score: 8 }), on(ending, { status: "dropped" }), on(planned, { status: "plan_to_watch" }), on(adult, { score: 10 })];
  const them = [on(fight, { score: 6 }), on(love, { score: 10 }), on(ending, {}), on(planned, { status: "plan_to_watch" }), on(theirsOnly, { score: 8 }), on(adult, { score: 1 })];
  const ids = (c: ReturnType<typeof compare>) => ({
    fights: c.fights.map((p) => p.mine.anime.id), common: c.common.map((p) => p.mine.anime.id), endings: c.endings.map((p) => p.mine.anime.id),
    together: c.together.map((p) => p.mine.anime.id), forMe: c.forMe.map((e) => e.anime.id), forThem: c.forThem.map((e) => e.anime.id),
  });
  const c = compare(me, them);
  expect(ids(c)).toEqual({ fights: [fight.id], common: [love.id], endings: [ending.id], together: [planned.id], forMe: [theirsOnly.id], forThem: [] });
  expect(c).toMatchObject({ shared: 5, scored: 3, hidden: 1 });
  expect(c.genres).toEqual([{ name: "Action", mine: 50, theirs: 25 }, { name: "Drama", mine: 50, theirs: 75 }]);
  expect(ids(compare(me, them, { adult: true })).fights).toEqual([adult.id, fight.id]);
});
