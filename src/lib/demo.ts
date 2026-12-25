import type { Entry, Season, Status } from "./types";

/**
 * Invented Anime for the labelled demo. None of these titles exist, so nobody can
 * mistake the numbers for a real person's. Seeded, so every visit looks the same.
 */
export const DEMO = "demo";

const A = ["Paper", "Neon", "Quiet", "Hollow", "Violet", "Seventh", "Glass", "Midnight", "Clockwork", "Salt", "Electric", "Distant", "Crimson", "Little"];
const B = ["Lanterns", "Orbit", "Alchemist", "Harbor", "Requiem", "Classroom", "Garden", "Signal", "Ronin", "Diner", "Cathedral", "Tide", "Courier", "Overture"];
const GENRES = ["Action", "Drama", "Sci-Fi", "Comedy", "Slice of Life", "Fantasy", "Mystery", "Romance", "Sports", "Supernatural", "Psychological", "Music"];
const STUDIOS = ["Studio Lumen", "Kitsune Works", "Ninth Cel", "Harbor Pictures", "Moonframe", "Tetra", "Paper Crane"];
const SEASONS: Season[] = ["winter", "spring", "summer", "fall"];

/** The demo's invented Rival. */
export const DEMO_RIVAL = "rival";

const seeded = (s: number) => () => ((s = (s * 48271) % 2147483647), s / 2147483647);
const MINE = 168;

/** The first `MINE` are the demo's own List. The rest are Anime only its Rival has seen. */
const invented: Entry[] = (() => {
  const rnd = seeded(20260);
  const pick = <T,>(xs: T[], bias = 1): T => xs[Math.floor(rnd() ** bias * xs.length)]!;

  return Array.from({ length: 196 }, (_, i): Entry => {
    const status: Status = i < 126 ? "completed" : i < 132 ? "watching" : i < 138 ? "on_hold" : i < 144 ? "dropped" : "plan_to_watch";
    const format = pick(["tv", "tv", "tv", "tv", "tv", "movie", "ona", "ova", "special"]);
    const episodes = format === "movie" || format === "special" ? 1 : pick([12, 12, 13, 12, 24, 25, 11, 50, 26]);
    const year = 2019 + Math.floor(rnd() ** 0.7 * 8);
    const month = 1 + Math.floor(rnd() * 12);
    const day = String(1 + Math.floor(rnd() * 28)).padStart(2, "0");
    const releaseYear = Math.max(1988, year - Math.floor(rnd() ** 3 * 32));
    const malScore = Math.round((6.2 + rnd() * 2.7) * 100) / 100;
    const dated = i % 11 !== 0;
    const scored = status === "completed" ? rnd() > 0.06 : status === "dropped";
    return {
      anime: {
        id: 9_000_000 + i,
        title: `${A[i % 14]} ${B[(i + Math.floor(i / 14)) % 14]}`,
        titleEnglish: null,
        picture: null,
        format,
        source: pick(["manga", "light_novel", "original"]),
        episodes,
        episodeSeconds: format === "movie" ? 6300 : 1420,
        season: pick(SEASONS),
        releaseYear,
        malScore,
        adult: false,
        genres: [...new Set([pick(GENRES, 1.6), pick(GENRES, 1.6), pick(GENRES)])],
        studios: [pick(STUDIOS, 1.5)],
      },
      status,
      score: scored ? Math.max(1, Math.min(10, Math.round(malScore + (rnd() - 0.45) * 4 - (status === "dropped" ? 3 : 0)))) : 0,
      progress: status === "completed" ? episodes : status === "plan_to_watch" ? 0 : Math.ceil(rnd() * episodes * 0.7),
      rewatching: false,
      rewatches: status === "completed" && rnd() > 0.93 ? 1 : 0,
      startDate: status === "plan_to_watch" || !dated ? null : `${year}-${String(Math.max(1, month - 1)).padStart(2, "0")}-01`,
      finishDate: status === "completed" && dated ? `${year}-${String(month).padStart(2, "0")}-${day}` : null,
      tags: [],
      comments: "",
      updatedAt: null,
    };
  });
})();

export const demoList = invented.slice(0, MINE);

export const demoRivalList: Entry[] = (() => {
  const rnd = seeded(777);
  return invented.filter((_, i) => i >= MINE || rnd() < 0.7).map((e): Entry => {
    const roll = rnd();
    const status: Status = roll < 0.78 ? "completed" : roll < 0.86 ? "dropped" : roll < 0.9 ? "watching" : "plan_to_watch";
    const base = e.score || e.anime.malScore!;
    // Mostly agrees, with the odd complete reversal so there is something to fight about.
    const score = Math.round((rnd() < 0.15 ? 11 - base : base) + (rnd() - 0.5) * 4);
    return {
      ...e,
      status,
      score: status === "completed" || status === "dropped" ? Math.max(1, Math.min(10, score)) : 0,
      progress: status === "completed" ? e.anime.episodes : status === "plan_to_watch" ? 0 : Math.ceil(rnd() * e.anime.episodes * 0.7),
      rewatches: 0,
      startDate: null,
      finishDate: null,
    };
  });
})();
