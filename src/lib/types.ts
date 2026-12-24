export type Status = "watching" | "completed" | "on_hold" | "dropped" | "plan_to_watch";
export type Season = "winter" | "spring" | "summer" | "fall";

/** Catalogue facts that are the same for everyone. */
export type Anime = {
  id: number;
  title: string;
  titleEnglish: string | null;
  picture: string | null;
  format: string;
  source: string | null;
  /** 0 when MyAnimeList does not know. */
  episodes: number;
  /** Average episode length in seconds, 0 when MyAnimeList does not know. */
  episodeSeconds: number;
  season: Season | null;
  releaseYear: number | null;
  malScore: number | null;
  adult: boolean;
  genres: string[];
  studios: string[];
};

/** One person's record of one Anime. */
export type Entry = {
  anime: Anime;
  status: Status;
  /** 0 means not scored. */
  score: number;
  progress: number;
  rewatching: boolean;
  rewatches: number;
  /** As entered on MyAnimeList: YYYY, YYYY-MM or YYYY-MM-DD. */
  startDate: string | null;
  finishDate: string | null;
  tags: string[];
  comments: string;
  /** When MyAnimeList last changed the Entry. Never evidence of watching. */
  updatedAt: string | null;
};
