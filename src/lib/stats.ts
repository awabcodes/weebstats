import type { Entry, Season } from "./types";

/*
 * Every statistic in the app comes from this file.
 *
 * - A year means the Finish date's year. All of an Entry's episodes count there.
 * - An Entry without a usable Finish date is Undated: all-time only, never in a year.
 * - Watch time = episodes watched x MyAnimeList's average episode length. It is an estimate.
 * - Entries with no episode length add no time; `untimed` says how many.
 */

const SEASONS: Season[] = ["winter", "spring", "summer", "fall"];
const SEASON_NAMES: Record<Season, string> = { winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" };
export const FORMAT_NAMES: Record<string, string> = {
  tv: "TV", movie: "Movie", ova: "OVA", ona: "ONA", special: "Special", tv_special: "TV special", music: "Music", cm: "Ad", pv: "Promo",
};

const yearOf = (d: string | null) => (d ? Number(d.slice(0, 4)) || null : null);
const monthOf = (d: string | null) => (d && d.length >= 7 ? Number(d.slice(5, 7)) || null : null);
export const finishYear = (e: Entry) => (e.status === "completed" ? yearOf(e.finishDate) : null);
const finishMonth = (e: Entry) => (e.status === "completed" ? monthOf(e.finishDate) : null);
export const isUndated = (e: Entry) => e.status === "completed" && finishYear(e) === null;

const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);
const mean = (xs: number[]) => (xs.length ? sum(xs, (x) => x) / xs.length : null);
const scores = (list: Entry[]) => list.filter((e) => e.score > 0).map((e) => e.score);

/** Episodes from the first watch. While rewatching, MyAnimeList reuses `progress` for the rewatch. */
const firstWatch = (e: Entry) => (e.status === "completed" ? e.anime.episodes || e.progress : e.progress);
/** Rewatches have no dates on MyAnimeList, so only all-time totals use this. */
const rewatched = (e: Entry) =>
  e.rewatches * (e.anime.episodes || e.progress) + (e.rewatching && e.status === "completed" ? e.progress : 0);

export function totals(list: Entry[], { rewatches = false } = {}) {
  const eps = (e: Entry) => firstWatch(e) + (rewatches ? rewatched(e) : 0);
  return {
    count: list.length,
    episodes: sum(list, eps),
    seconds: sum(list, (e) => eps(e) * e.anime.episodeSeconds),
    untimed: list.filter((e) => eps(e) > 0 && !e.anime.episodeSeconds).length,
    score: mean(scores(list)),
    scored: scores(list).length,
  };
}

export type Group = { name: string; count: number; seconds: number; score: number | null; scored: number };

/** Groups Entries by one or more labels each, biggest first. */
function groupBy(list: Entry[], labels: (e: Entry) => (string | null)[]): Group[] {
  const groups = new Map<string, Entry[]>();
  for (const e of list)
    for (const name of new Set(labels(e))) if (name) groups.set(name, [...(groups.get(name) ?? []), e]);
  return [...groups]
    .map(([name, es]) => {
      const t = totals(es);
      return { name, count: t.count, seconds: t.seconds, score: t.score, scored: t.scored };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Best average among groups with at least `min` scored Entries, so one lucky 10 can't win. */
export const bestRated = (groups: Group[], min = 5) =>
  groups.filter((g) => g.scored >= min).sort((a, b) => b.score! - a.score! || b.scored - a.scored);

/**
 * MyAnimeList sends genres, themes, demographics and the "Award Winning" tag as one list.
 * These are the ones its own site files under genres; the rest are grouped as themes.
 */
const GENRES = new Set([
  "Action", "Adventure", "Avant Garde", "Boys Love", "Comedy", "Drama", "Ecchi", "Erotica", "Fantasy", "Girls Love", "Gourmet",
  "Hentai", "Horror", "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Suspense",
]);
const genresOf = (e: Entry) => e.anime.genres.filter((g) => GENRES.has(g));
export const byGenre = (list: Entry[]) => groupBy(list, genresOf);
export const byTheme = (list: Entry[]) => groupBy(list, (e) => e.anime.genres.filter((g) => !GENRES.has(g) && g !== "Award Winning"));
export const byStudio = (list: Entry[]) => groupBy(list, (e) => e.anime.studios);
export const byFormat = (list: Entry[]) => groupBy(list, (e) => [FORMAT_NAMES[e.anime.format] ?? "Other"]);
export const bySeason = (list: Entry[]) => {
  const g = groupBy(list, (e) => [e.anime.season]);
  return SEASONS.map((s) => ({ ...(g.find((x) => x.name === s) ?? { count: 0, seconds: 0, score: null, scored: 0 }), name: SEASON_NAMES[s] }));
};
export const byDecade = (list: Entry[]) =>
  groupBy(list, (e) => [e.anime.releaseYear ? `${Math.floor(e.anime.releaseYear / 10) * 10}s` : null]).sort((a, b) => a.name.localeCompare(b.name));

const LENGTHS: [string, number][] = [["1", 1], ["2–12", 12], ["13", 13], ["14–26", 26], ["27–52", 52], ["53+", Infinity]];
export const byLength = (list: Entry[]) => {
  const known = list.filter((e) => e.anime.episodes > 0);
  const g = groupBy(known, (e) => [LENGTHS.find(([, max]) => e.anime.episodes <= max)![0]]);
  return LENGTHS.map(([name]) => ({ name, count: g.find((x) => x.name === name)?.count ?? 0 }));
};

export const scoreCounts = (list: Entry[]) =>
  Array.from({ length: 10 }, (_, i) => ({ score: i + 1, count: list.filter((e) => e.score === i + 1).length }));

/** Your score minus MyAnimeList's average, over Entries that have both. */
export function versusMal(list: Entry[]) {
  const both = list.filter((e) => e.score > 0 && e.anime.malScore);
  const gap = (e: Entry) => e.score - e.anime.malScore!;
  const sorted = both.toSorted((a, b) => gap(b) - gap(a));
  return {
    count: both.length,
    gap: mean(both.map(gap)),
    higher: sorted.filter((e) => gap(e) > 0).slice(0, 5),
    lower: sorted.filter((e) => gap(e) < 0).reverse().slice(0, 5),
  };
}

/** Every year from the first to the last Finish date, including empty ones. */
export function byYear(list: Entry[]) {
  const years = list.map(finishYear).filter((y) => y !== null);
  if (!years.length) return [];
  const first = Math.min(...years);
  return Array.from({ length: Math.max(...years) - first + 1 }, (_, i) => {
    const entries = list.filter((e) => finishYear(e) === first + i);
    return { year: first + i, ...totals(entries), top: byGenre(entries)[0]?.name ?? null };
  });
}

export const replayYears = (list: Entry[]) => byYear(list).filter((y) => y.count > 0).map((y) => y.year).reverse();

export const favourites = (list: Entry[], n = 10) =>
  list.filter((e) => e.score > 0)
    .toSorted((a, b) => b.score - a.score || (b.anime.malScore ?? 0) - (a.anime.malScore ?? 0) || a.anime.title.localeCompare(b.anime.title))
    .slice(0, n);

export type Personality = { name: string; why: string };
const MIN_FOR_PERSONALITY = 10;
const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * Picks the trait that goes furthest past its own threshold. Null when fewer than ten
 * Anime were finished. `abandoned` is what was dropped or put on hold over the same period,
 * or null when that can't be known.
 */
export function personality(finished: Entry[], abandoned: number | null): Personality | null {
  const n = finished.length;
  if (n < MIN_FOR_PERSONALITY) return null;
  const share = (f: (e: Entry) => boolean) => finished.filter(f).length / n;
  const top = byGenre(finished)[0];
  const topShare = (top?.count ?? 0) / n;
  const gap = versusMal(finished).count >= MIN_FOR_PERSONALITY ? versusMal(finished).gap! : 0;
  const seasonal = share((e) => finishYear(e) !== null && finishYear(e) === e.anime.releaseYear);
  const old = share((e) => finishYear(e) !== null && e.anime.releaseYear !== null && finishYear(e)! - e.anime.releaseYear >= 15);
  const movies = share((e) => e.anime.format === "movie");
  const long = share((e) => e.anime.episodes >= 50);
  const kept = abandoned === null ? 0 : n / (n + abandoned);

  // [value, threshold, value at which the trait is as strong as it gets]
  const traits: [number, number, number, Personality][] = [
    [kept, 0.9, 1, { name: "The Completionist", why: `You finished ${pct(kept)} of the anime you didn't leave in progress.` }],
    [seasonal, 0.5, 1, { name: "The Seasonal Explorer", why: `${pct(seasonal)} of what you finished came out that same year.` }],
    [old, 0.25, 0.8, { name: "The Time Traveller", why: `${pct(old)} of what you finished was at least 15 years old when you watched it.` }],
    [1 - topShare, 0.65, 0.85, { name: "The Genre Hopper", why: `Your top genre, ${top?.name}, is only ${pct(topShare)} of what you finished.` }],
    [topShare, 0.6, 1, { name: `The ${top?.name} Devotee`, why: `${pct(topShare)} of what you finished was ${top?.name}.` }],
    [movies, 0.3, 0.8, { name: "The Film Buff", why: `${pct(movies)} of what you finished was a movie.` }],
    [long, 0.15, 0.5, { name: "The Marathoner", why: `${pct(long)} of what you finished ran for 50 episodes or more.` }],
    [-gap, 0.6, 2, { name: "The Tough Critic", why: `You score ${(-gap).toFixed(1)} points below MyAnimeList's average.` }],
    [gap, 0.6, 2, { name: "The Enthusiast", why: `You score ${gap.toFixed(1)} points above MyAnimeList's average.` }],
  ];
  const best = traits
    .map(([value, from, to, p]) => ({ p, strength: (value - from) / (to - from) }))
    .filter((t) => t.strength >= 0)
    .sort((a, b) => b.strength - a.strength)[0];
  return best?.p ?? { name: "The All-Rounder", why: "No single habit stands out: your genres, eras, formats and scores are all balanced." };
}

export function allTimePersonality(list: Entry[]) {
  return personality(
    list.filter((e) => e.status === "completed"),
    list.filter((e) => e.status === "dropped" || e.status === "on_hold").length,
  );
}

/** Drops adult titles, for anything meant to be shown to other people. */
export const publicOnly = (list: Entry[]) => list.filter((e) => !e.anime.adult);

/** Counts always cover everything. Titles, genres, studios and traits skip adult Entries unless asked. */
export function replay(list: Entry[], year: number, { adult = false } = {}) {
  const finished = list.filter((e) => finishYear(e) === year);
  const shown = adult ? finished : publicOnly(finished);
  const earlier = list.filter((e) => (finishYear(e) ?? Infinity) < year);
  const before = new Set(earlier.flatMap(genresOf));
  const released = shown.filter((e) => e.anime.releaseYear).toSorted((a, b) => a.anime.releaseYear! - b.anime.releaseYear!);
  return {
    year,
    ...totals(finished),
    /** Started this year and not finished since. Adds no episodes or time. */
    started: list.filter((e) => yearOf(e.startDate) === year && e.status !== "completed" && e.status !== "plan_to_watch").length,
    undated: list.filter(isUndated).length,
    genres: byGenre(shown),
    studios: byStudio(shown),
    seasons: bySeason(shown),
    months: Array.from({ length: 12 }, (_, i) => finished.filter((e) => finishMonth(e) === i + 1).length),
    favourites: favourites(shown, 5),
    scoreCounts: scoreCounts(finished),
    versusMal: versusMal(shown),
    // An Undated Entry may already have covered a genre, so this is "new among dated Entries".
    newGenres: earlier.length ? [...new Set(shown.flatMap(genresOf))].filter((g) => !before.has(g)) : [],
    oldest: released[0] ?? null,
    newest: released.at(-1) ?? null,
    // MyAnimeList doesn't reliably date drops, so a year can't know what was abandoned.
    personality: personality(shown, null),
  };
}
export type Replay = ReturnType<typeof replay>;

const MIN_SHARED = 10;
const SHOWN = 6;
type Pair = { mine: Entry; theirs: Entry };

/**
 * How often two people agree on which of two Anime is better, over every pair both of them
 * ranked. Pairs that either person scored the same say nothing and are skipped, so a harsh
 * scorer and a generous one can still match. 50 is a coin flip.
 *
 * Null with fewer than ten shared scores, or when almost all of them are ties.
 */
export function tasteMatch(scored: Pair[]) {
  let agreed = 0;
  let ranked = 0;
  scored.forEach((a, i) => {
    for (const b of scored.slice(i + 1)) {
      const way = (a.mine.score - b.mine.score) * (a.theirs.score - b.theirs.score);
      if (way === 0) continue;
      ranked++;
      if (way > 0) agreed++;
    }
  });
  return scored.length < MIN_SHARED || ranked < MIN_SHARED ? null : Math.round((agreed / ranked) * 100);
}

export const matchVerdict = (match: number) =>
  match >= 80 ? "Practically the same person" : match >= 65 ? "Kindred spirits" : match > 55 ? "Friendly disagreement" : match >= 45 ? "A coin flip" : "Natural opposites";

/** Taste match counts everything. Titles and genres skip Anime that either List marks adult, unless asked. */
export function compare(me: Entry[], them: Entry[], { adult = false } = {}) {
  const theirs = new Map(them.map((e) => [e.anime.id, e]));
  const mine = new Map(me.map((e) => [e.anime.id, e]));
  const hidden = new Set(adult ? [] : [...me, ...them].filter((e) => e.anime.adult).map((e) => e.anime.id));
  const visible = (e: Entry) => !hidden.has(e.anime.id);

  const everyPair = me.flatMap((e): Pair[] => (theirs.has(e.anime.id) ? [{ mine: e, theirs: theirs.get(e.anime.id)! }] : []));
  const bothScored = everyPair.filter((p) => p.mine.score > 0 && p.theirs.score > 0);
  const pairs = everyPair.filter((p) => visible(p.mine));
  const scored = bothScored.filter((p) => visible(p.mine));
  const total = (p: Pair) => p.mine.score + p.theirs.score;
  const gap = (p: Pair) => Math.abs(p.mine.score - p.theirs.score);
  const popular = (a: Pair, b: Pair) => (b.mine.anime.malScore ?? 0) - (a.mine.anime.malScore ?? 0) || a.mine.anime.title.localeCompare(b.mine.anime.title);
  /** What `from` loved and `to` hasn't started. */
  const suggest = (from: Entry[], to: Map<number, Entry>) =>
    favourites(from.filter((e) => visible(e) && e.score >= 8 && (to.get(e.anime.id)?.status ?? "plan_to_watch") === "plan_to_watch"), SHOWN);

  const done = (list: Entry[]) => list.filter((e) => e.status === "completed" && visible(e));
  const [myDone, theirDone] = [done(me), done(them)];
  const share = (list: Entry[]) => new Map(byGenre(list).map((g) => [g.name, Math.round((g.count / list.length) * 100)]));
  const [myShare, theirShare] = [share(myDone), share(theirDone)];

  return {
    match: tasteMatch(bothScored),
    shared: everyPair.length,
    scored: bothScored.length,
    hidden: hidden.size,
    fights: scored.filter((p) => gap(p) >= 3).sort((a, b) => gap(b) - gap(a) || popular(a, b)).slice(0, SHOWN),
    common: scored.filter((p) => p.mine.score >= 8 && p.theirs.score >= 8).sort((a, b) => total(b) - total(a) || popular(a, b)).slice(0, SHOWN),
    forMe: suggest(them, mine),
    forThem: suggest(me, theirs),
    endings: pairs.filter((p) => [p.mine.status, p.theirs.status].sort().join() === "completed,dropped").sort(popular).slice(0, SHOWN),
    together: pairs.filter((p) => p.mine.status === "plan_to_watch" && p.theirs.status === "plan_to_watch").sort(popular).slice(0, SHOWN),
    /** Percent of each person's finished Anime, biggest difference first. */
    genres: !myDone.length || !theirDone.length ? [] : [...new Set([...myShare.keys(), ...theirShare.keys()])]
      .map((name) => ({ name, mine: myShare.get(name) ?? 0, theirs: theirShare.get(name) ?? 0 }))
      .filter((g) => g.mine !== g.theirs)
      .sort((a, b) => Math.abs(b.mine - b.theirs) - Math.abs(a.mine - a.theirs) || a.name.localeCompare(b.name))
      .slice(0, SHOWN),
  };
}
export type Comparison = ReturnType<typeof compare>;
