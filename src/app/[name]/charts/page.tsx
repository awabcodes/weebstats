import Link from "next/link";
import { Columns, type Bar } from "@/components/charts";
import { Ranking } from "@/components/ranking";
import { hours, int, one, percent, plural } from "@/lib/format";
import { load } from "@/lib/load";
import { bestRated, byDecade, byFormat, byGenre, byLength, bySeason, byStudio, byTheme, byYear, finishYear, replayYears, scoreCounts, versusMal, type Group } from "@/lib/stats";
import type { Entry } from "@/lib/types";

export const metadata = { title: "Charts" };

const shows = (g: Group): Bar => ({ label: g.name, value: g.count, text: plural(g.count, "show"), detail: g.score === null ? undefined : `${one(g.score)} average` });
const rated = (g: Group): Bar => ({ label: g.name, value: g.score!, text: one(g.score), detail: plural(g.scored, "scored show") });

function Chart({ title, note, wide, empty, children }: { title: string; note?: string; wide?: boolean; empty?: string | false; children: React.ReactNode }) {
  return (
    <section className={wide ? "md:col-span-2" : ""}>
      <h2 className="text-xl">{title}</h2>
      {note && <p className="note mt-1">{note}</p>}
      <div className="mt-5">{empty ? <p className="rounded-md border p-5 text-sm text-muted-foreground">{empty}</p> : children}</div>
    </section>
  );
}

function Gaps({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="mt-2 divide-y text-sm">
        {entries.map((e) => (
          <li key={e.anime.id} className="flex justify-between gap-4 py-2">
            <span className="truncate">{e.anime.title}</span>
            <span className="shrink-0 text-muted-foreground"><b className="font-medium text-foreground">{e.score}</b> vs {e.anime.malScore!.toFixed(2)}</span>
          </li>
        ))}
        {!entries.length && <li className="py-2 text-muted-foreground">None</li>}
      </ul>
    </div>
  );
}

export default async function Charts({ params, searchParams }: PageProps<"/[name]/charts">) {
  const { name, list } = await load((await params).name);
  const years = replayYears(list);
  const asked = Number((await searchParams).year);
  const year = years.includes(asked) ? asked : null;
  const done = list.filter((e) => e.status === "completed" && (year === null || finishYear(e) === year));
  const perYear = byYear(list);
  const genres = byGenre(done);
  const themes = byTheme(done);
  const studios = byStudio(done);
  const vs = versusMal(done);
  const scored = done.filter((e) => e.score > 0).length;
  const few = "Needs at least 5 scored shows in one group.";

  return (
    <>
      <h1 className="text-4xl">{year ? `What you finished in ${year}` : "Everything you've finished"}</h1>
      <nav aria-label="Year" className="mt-5 flex gap-2 overflow-x-auto pb-2">
        {[null, ...years].map((y) => (
          <Link key={y ?? "all"} href={y ? `?year=${y}` : "?"} scroll={false} aria-current={y === year ? "true" : undefined}
            className="shrink-0 rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground aria-[current=true]:border-neon aria-[current=true]:text-foreground">
            {y ?? "All time"}
          </Link>
        ))}
      </nav>
      <p className="note mt-2">Shows count in the year you finished them. Rewatches aren&apos;t included here because MyAnimeList doesn&apos;t date them.</p>

      <div className="mt-10 grid gap-x-12 gap-y-14 md:grid-cols-2">
        {!year && (
          <>
            <Chart title="Shows finished per year" empty={!perYear.length && "Add finish dates on MyAnimeList to see this."}>
              <Columns label="Shows finished per year" bars={perYear.map((y) => ({ label: String(y.year), value: y.count, text: plural(y.count, "show"), detail: y.top ? `Mostly ${y.top}` : undefined }))} />
            </Chart>
            <Chart title="Estimated hours per year" empty={!perYear.length && "Add finish dates on MyAnimeList to see this."}>
              <Columns label="Estimated hours per year" bars={perYear.map((y) => ({ label: String(y.year), value: hours(y.seconds), text: `${int(hours(y.seconds))} hours`, detail: plural(y.episodes, "episode") }))} />
            </Chart>
          </>
        )}
        <Chart title="How you score" note={`${plural(scored, "scored show")} out of ${done.length}`} empty={!scored && "You haven't scored any of these shows."}>
          <Columns label="How you score" bars={scoreCounts(done).map((s) => ({ label: String(s.score), value: s.count, text: plural(s.count, "show"), detail: `${percent(s.count, scored)}% of your scores` }))} />
        </Chart>
        <Chart title="You against MyAnimeList" empty={!vs.count && "Needs shows that both you and MyAnimeList have scored."}
          note={vs.gap === null ? undefined : `On average you score ${Math.abs(vs.gap).toFixed(1)} points ${vs.gap < 0 ? "lower" : "higher"}, across ${plural(vs.count, "show")}.`}>
          <div className="grid gap-6"><Gaps title="You liked these more" entries={vs.higher} /><Gaps title="You liked these less" entries={vs.lower} /></div>
        </Chart>
        <Chart title="Genres you watch most" note="A show counts once in each of its genres."><Ranking bars={genres.slice(0, 10).map(shows)} /></Chart>
        <Chart title="Genres you rate highest" note="Genres with at least 5 scored shows." empty={!bestRated(genres).length && few}><Ranking bars={bestRated(genres).slice(0, 10).map(rated)} /></Chart>
        <Chart title="Themes you watch most" note="Settings, audiences and story types, as tagged on MyAnimeList." empty={!themes.length && "None of these shows have theme tags."}><Ranking bars={themes.slice(0, 10).map(shows)} /></Chart>
        <Chart title="Themes you rate highest" note="Themes with at least 5 scored shows." empty={!bestRated(themes).length && few}><Ranking bars={bestRated(themes).slice(0, 10).map(rated)} /></Chart>
        <Chart title="Studios you watch most"><Ranking bars={studios.slice(0, 8).map(shows)} /></Chart>
        <Chart title="Studios you rate highest" note="Studios with at least 5 scored shows." empty={!bestRated(studios).length && few}><Ranking bars={bestRated(studios).slice(0, 8).map(rated)} /></Chart>
        <Chart title="Release season" note="When the shows first aired, not when you watched them."><Columns label="Release season" bars={bySeason(done).map(shows)} /></Chart>
        <Chart title="Release decade"><Columns label="Release decade" bars={byDecade(done).map(shows)} /></Chart>
        <Chart title="Format"><Ranking bars={byFormat(done).map(shows)} /></Chart>
        <Chart title="Episodes per show"><Columns label="Episodes per show" bars={byLength(done).map((l) => ({ label: l.name, value: l.count, text: plural(l.count, "show") }))} /></Chart>
      </div>
    </>
  );
}
