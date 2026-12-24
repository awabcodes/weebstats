import Link from "next/link";
import { Cover } from "@/components/cover";
import { Shelf } from "@/components/shelf";
import { days, int, one, plural } from "@/lib/format";
import { load } from "@/lib/load";
import { allTimePersonality, bestRated, byGenre, byStudio, byYear, favourites, finishYear, isUndated, replayYears, totals } from "@/lib/stats";
import type { Status } from "@/lib/types";

const STATUSES: [Status, string][] = [["completed", "Completed"], ["watching", "Watching"], ["on_hold", "On hold"], ["dropped", "Dropped"], ["plan_to_watch", "Plan to watch"]];

export default async function Overview({ params }: PageProps<"/[name]">) {
  const { name, list } = await load((await params).name);
  if (!list.length)
    return <><h1 className="text-4xl">This list is empty</h1><p className="mt-3 text-muted-foreground">Add some anime on MyAnimeList, then press Sync now.</p></>;

  const t = totals(list, { rewatches: true });
  const spines = list.flatMap((e) => {
    const year = finishYear(e);
    return year ? [{ id: e.anime.id, title: e.anime.title, year, date: e.finishDate!, score: e.score }] : [];
  });
  const undated = list.filter(isUndated).length;
  const persona = allTimePersonality(list);
  const [latest] = replayYears(list);
  const genres = byGenre(list.filter((e) => e.status === "completed"));
  const best = bestRated(genres)[0];
  const busiest = byYear(list).sort((a, b) => b.count - a.count)[0];
  const top = favourites(list, 6);
  const facts: [string, string, string][] = [
    ["Average score", one(t.score), `across ${plural(t.scored, "scored show")}`],
    ["Busiest year", busiest ? String(busiest.year) : "–", busiest ? `${plural(busiest.count, "show")} finished` : "No finish dates yet"],
    ["Most watched genre", genres[0]?.name ?? "–", `${plural(genres[0]?.count ?? 0, "show")} of ${genres.length} genres`],
    ["Best rated genre", best?.name ?? "–", best ? `${one(best.score)} average, at least 5 scored` : "Score 5 shows in one genre"],
    ["Studios explored", int(byStudio(list.filter((e) => e.progress > 0)).length), "from everything you've started"],
  ];

  return (
    <div className="space-y-16">
      <section>
        <h1 className="max-w-4xl text-4xl leading-tight sm:text-6xl sm:leading-[1.05]">{days(t.seconds)} days of anime, one block at a time.</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          About {int(t.seconds / 3600)} hours over {plural(t.episodes, "episode")}, rewatches included. Estimated from MyAnimeList&apos;s average episode lengths
          {t.untimed > 0 && `; ${plural(t.untimed, "show")} without a listed length ${t.untimed === 1 ? "is" : "are"} left out`}.
        </p>
        <div className="mt-10">
          {spines.length ? <Shelf spines={spines} /> : <p className="rounded-md border p-6 text-muted-foreground">None of your completed shows have a finish date on MyAnimeList, so there&apos;s no timeline to draw. Add dates there and sync again.</p>}
          {undated > 0 && spines.length > 0 && <p className="note mt-3">{plural(undated, "finished show")} with no finish date {undated === 1 ? "isn't" : "aren't"} on the shelf.</p>}
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-y py-8 md:grid-cols-5">
        {facts.map(([label, value, note]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-2xl font-bold">{value}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-12 md:grid-cols-2">
        <section>
          <h2>What&apos;s on the list</h2>
          <ul className="mt-5 divide-y">
            {STATUSES.map(([status, label]) => (
              <li key={status}>
                <Link href={`/${name}/list?status=${status}`} className="flex justify-between py-2.5 hover:text-neon">
                  {label}<b className="font-heading">{int(list.filter((e) => e.status === status).length)}</b>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="cut flex flex-col justify-between gap-8 bg-deep p-7">
          <div>
            <p className="text-sm text-primary">Your anime personality</p>
            <h2 className="mt-1 text-3xl">{persona?.name ?? "Not enough to say yet"}</h2>
            <p className="mt-2">{persona?.why ?? "Finish at least 10 shows to get one."}</p>
          </div>
          {latest && <Link href={`/${name}/replay/${latest}`} className="w-fit rounded-md bg-pink px-4 py-2.5 font-medium text-primary-foreground hover:bg-pink/85">Play your {latest} Replay</Link>}
        </section>
      </div>

      {top.length > 0 && (
        <section>
          <h2>Your highest scores</h2>
          <ol className="mt-5 grid grid-cols-3 gap-4 md:grid-cols-6">
            {top.map((e) => (
              <li key={e.anime.id}>
                <Cover anime={e.anime} />
                <p className="mt-2 line-clamp-2 text-sm">{e.anime.title}</p>
                <p className="text-sm text-muted-foreground">{e.score}</p>
              </li>
            ))}
          </ol>
          <p className="note mt-4">Ties go to the show with the higher MyAnimeList average.</p>
        </section>
      )}
    </div>
  );
}
