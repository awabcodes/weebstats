import type { Entry } from "./types";

const STATUS = {
  watching: "Watching",
  completed: "Completed",
  on_hold: "On-Hold",
  dropped: "Dropped",
  plan_to_watch: "Plan to Watch",
} as const;

// Control characters are illegal in XML 1.0 even when escaped, and "]]>" would end the section early.
const cdata = (s: string) =>
  `<![CDATA[${s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
/** MyAnimeList writes unknown date parts as zeros. */
const date = (d: string | null) => {
  const [y = "0000", m = "00", day = "00"] = d?.split("-") ?? [];
  return `${y}-${m}-${day}`;
};

/** The format MyAnimeList's own import page accepts. */
export function toMalXml(username: string, list: Entry[]): string {
  const rows = list.map(
    (e) => `  <anime>
    <series_animedb_id>${e.anime.id}</series_animedb_id>
    <series_title>${cdata(e.anime.title)}</series_title>
    <series_episodes>${e.anime.episodes}</series_episodes>
    <my_watched_episodes>${e.progress}</my_watched_episodes>
    <my_start_date>${date(e.startDate)}</my_start_date>
    <my_finish_date>${date(e.finishDate)}</my_finish_date>
    <my_score>${e.score}</my_score>
    <my_status>${STATUS[e.status]}</my_status>
    <my_comments>${cdata(e.comments)}</my_comments>
    <my_times_watched>${e.rewatches}</my_times_watched>
    <my_tags>${cdata(e.tags.join(", "))}</my_tags>
    <my_rewatching>${e.rewatching ? 1 : 0}</my_rewatching>
    <update_on_import>1</update_on_import>
  </anime>`,
  );
  return `<?xml version="1.0" encoding="UTF-8" ?>
<myanimelist>
  <myinfo>
    <user_name>${cdata(username)}</user_name>
    <user_export_type>1</user_export_type>
    <user_total_anime>${list.length}</user_total_anime>
  </myinfo>
${rows.join("\n")}
</myanimelist>
`;
}
