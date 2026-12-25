import type { Entry, Season, Status } from "./types";

/** An error whose message is safe and useful to show to the person. */
export class MalError extends Error {}

const FIELDS =
  "list_status{start_date,finish_date,num_times_rewatched,tags,comments}," +
  "alternative_titles,main_picture,media_type,source,num_episodes,average_episode_duration," +
  "start_season,start_date,mean,nsfw,genres,studios";
const PAGE = 1000;
const TRIES = 4;

type Edge = {
  node: {
    id: number;
    title: string;
    alternative_titles?: { en?: string };
    main_picture?: { medium?: string; large?: string };
    media_type?: string;
    source?: string;
    num_episodes?: number;
    average_episode_duration?: number;
    start_season?: { year: number; season: Season };
    start_date?: string;
    mean?: number;
    nsfw?: string;
    genres?: { name: string }[];
    studios?: { name: string }[];
  };
  list_status: {
    status?: Status;
    score?: number;
    num_episodes_watched?: number;
    is_rewatching?: boolean;
    num_times_rewatched?: number;
    start_date?: string;
    finish_date?: string;
    tags?: string[];
    comments?: string;
    updated_at?: string;
  };
};

const isUsername = (s: string) => /^[A-Za-z0-9_-]{2,16}$/.test(s);

function toEntry({ node: n, list_status: s }: Edge): Entry {
  const genres = n.genres?.map((g) => g.name) ?? [];
  return {
    anime: {
      id: n.id,
      title: n.title,
      titleEnglish: n.alternative_titles?.en || null,
      picture: n.main_picture?.large ?? n.main_picture?.medium ?? null,
      format: n.media_type ?? "unknown",
      source: n.source ?? null,
      episodes: n.num_episodes ?? 0,
      episodeSeconds: n.average_episode_duration ?? 0,
      season: n.start_season?.season ?? null,
      releaseYear: n.start_season?.year ?? (Number(n.start_date?.slice(0, 4)) || null),
      malScore: n.mean ?? null,
      adult: n.nsfw === "black" || genres.includes("Hentai") || genres.includes("Erotica"),
      genres,
      studios: n.studios?.map((x) => x.name) ?? [],
    },
    status: s.status ?? "plan_to_watch",
    score: s.score ?? 0,
    progress: s.num_episodes_watched ?? 0,
    rewatching: s.is_rewatching ?? false,
    rewatches: s.num_times_rewatched ?? 0,
    startDate: s.start_date || null,
    finishDate: s.finish_date || null,
    tags: s.tags ?? [],
    comments: s.comments ?? "",
    updatedAt: s.updated_at ?? null,
  };
}

async function getPage(url: URL, clientId: string, wait: number) {
  for (let attempt = 1; ; attempt++) {
    let res: Response | null = null;
    try {
      res = await fetch(url, {
        headers: { "X-MAL-CLIENT-ID": clientId },
        signal: AbortSignal.timeout(30_000),
        cache: "no-store",
      });
    } catch {
      // Network trouble or a timeout: treated like a server error below.
    }
    if (res?.ok) return (await res.json()) as { data: Edge[]; paging?: { next?: string } };

    if (res?.status === 404) throw new MalError("MyAnimeList has no user with that name.");
    if (res?.status === 400 || res?.status === 401)
      throw new MalError("MyAnimeList rejected the client ID. Check MAL_CLIENT_ID.");
    if (res?.status === 403)
      throw new MalError(
        "MyAnimeList refused to share this list. It is probably private: its owner can make the anime list public in List Settings on MyAnimeList, then you can try again.",
      );
    if (attempt === TRIES)
      throw new MalError("MyAnimeList isn't responding right now. Your saved data hasn't changed. Try again in a few minutes.");
    const retryAfter = Number(res?.headers.get("retry-after")) * 1000;
    await new Promise((r) => setTimeout(r, Math.min(retryAfter || wait * 2 ** (attempt - 1), 60_000)));
  }
}

/** Reads a person's whole public List. Never writes to MyAnimeList. */
export async function readList(username: string, { wait = 1000 } = {}): Promise<Entry[]> {
  const clientId = process.env.MAL_CLIENT_ID;
  if (!clientId) throw new MalError("MAL_CLIENT_ID isn't set, so weebstats can't reach MyAnimeList yet.");
  if (!isUsername(username)) throw new MalError("That isn't a valid MyAnimeList username.");

  const byId = new Map<number, Entry>();
  for (let offset = 0; ; offset += PAGE) {
    const url = new URL(`https://api.myanimelist.net/v2/users/${username}/animelist`);
    url.search = new URLSearchParams({ fields: FIELDS, limit: String(PAGE), offset: String(offset), nsfw: "true" }).toString();
    const page = await getPage(url, clientId, wait);
    for (const edge of page.data) byId.set(edge.node.id, toEntry(edge));
    if (!page.paging?.next || page.data.length === 0) return [...byId.values()];
  }
}
