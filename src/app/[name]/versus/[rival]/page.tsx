import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/cover";
import { RivalControls } from "@/components/rival-forms";
import { days, int, one, plural, when } from "@/lib/format";
import { loadVersus } from "@/lib/load";
import { allTimePersonality, compare, matchVerdict, publicOnly, totals } from "@/lib/stats";
import type { Entry } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[name]/versus/[rival]">): Promise<Metadata> {
  const { name, rival } = await params;
  const versus = await loadVersus(name, rival);
  return { title: `${versus.me.name} vs ${versus.rival.name}` };
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {note && <p className="note mt-1">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const Shows = ({ items }: { items: { entry: Entry; below: React.ReactNode }[] }) => (
  <ol className="grid grid-cols-3 gap-4 md:grid-cols-6">
    {items.map(({ entry, below }) => (
      <li key={entry.anime.id}>
        <Cover anime={entry.anime} />
        <p className="mt-2 line-clamp-2 text-sm">{entry.anime.title}</p>
        <div className="mt-1 text-sm text-muted-foreground">{below}</div>
      </li>
    ))}
  </ol>
);

const Scores = ({ mine, theirs }: { mine: Entry; theirs: Entry }) => (
  <>
    <p>You <b className="font-heading text-neon">{mine.score}</b></p>
    <p>Them <b className="font-heading text-pink">{theirs.score}</b></p>
  </>
);

const facts = (list: Entry[], adult: boolean) => {
  const t = totals(list, { rewatches: true });
  return [days(t.seconds), int(list.filter((e) => e.status === "completed").length), int(t.episodes), one(t.score), allTimePersonality(adult ? list : publicOnly(list))?.name ?? "–"];
};
const FACTS = ["Days watched (estimated)", "Shows finished", "Episodes", "Average score", "Personality"];

export default async function VersusRival({ params, searchParams }: PageProps<"/[name]/versus/[rival]">) {
  const { name, rival: rivalName } = await params;
  const { me, rival } = await loadVersus(name, rivalName);
  const adult = (await searchParams).adult === "1";
  const c = compare(me.list, rival.list, { adult });
  const hidden = adult ? compare(me.list, rival.list).hidden : c.hidden;
  const [mine, theirs] = [facts(me.list, adult), facts(rival.list, adult)];
  // At least 20 points, so near-identical tastes don't draw full-width bars.
  const widest = Math.max(20, ...c.genres.map((g) => Math.abs(g.mine - g.theirs)));
  const card = `/${me.name}/versus/${rival.name}/card${adult ? "?adult=1" : ""}`;
  const loved = (list: Entry[]) => list.map((entry) => ({ entry, below: `Scored ${entry.score}` }));

  return (
    <div className="space-y-16">
      <section>
        <h1 className="text-3xl break-words sm:text-5xl"><span className="text-neon">{me.name}</span> vs <span className="text-pink">{rival.name}</span></h1>
        <div className="cut mt-8 bg-deep p-7 sm:p-10">
          <p className="text-sm text-primary">Taste match</p>
          {c.match === null ? (
            <>
              <p className="mt-2 font-heading text-4xl font-bold">Not enough in common yet</p>
              <p className="mt-3 max-w-xl">
                {c.scored < 10 ? `You've both scored ${plural(c.scored, "show")}. It takes 10 to work out a match.` : "One of you gives almost everything the same score, so there's nothing to compare."}
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 font-heading text-8xl leading-none font-bold sm:text-9xl">{c.match}%</p>
              <p className="mt-3 font-heading text-2xl font-bold">{matchVerdict(c.match)}</p>
              <div aria-hidden className="relative mt-6 h-2 max-w-xl rounded-sm bg-background/50">
                <div className="h-full rounded-sm bg-pink" style={{ width: `${c.match}%` }} />
                <i className="absolute -top-1 left-1/2 h-4 w-0.5 bg-foreground" />
              </div>
              <p className="mt-4 max-w-xl">
                Pick two shows you both scored: {c.match}% of the time, you agree on which is better. 50% would be a coin flip. Based on {plural(c.scored, "show")} you both scored; ties don&apos;t count.
              </p>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a href={card} download={`${me.name}-vs-${rival.name}.png`} className="text-sm text-neon hover:underline">Save as a card</a>
          {rival.readAt && <RivalControls name={me.name} rival={rival.name} read={when(rival.readAt)} />}
        </div>
        {hidden > 0 && (
          <p className="note mt-3">
            {adult ? "Adult titles can appear here and on the card. " : "Adult titles aren't named here or on the card. "}
            <Link href={adult ? "?" : "?adult=1"} scroll={false} className="text-neon underline">{adult ? "Hide them" : "Allow them"}</Link>
          </p>
        )}
      </section>

      {c.fights.length > 0 && (
        <Section title="Your biggest fights" note="Shows you scored at least 3 points apart.">
          <Shows items={c.fights.map((p) => ({ entry: p.mine, below: <Scores {...p} /> }))} />
        </Section>
      )}
      {c.common.length > 0 && (
        <Section title="Common ground" note="You both gave these 8 or more.">
          <Shows items={c.common.map((p) => ({ entry: p.mine, below: <Scores {...p} /> }))} />
        </Section>
      )}

      <Section title="Side by side">
        <table className="w-full table-fixed text-left">
          <thead>
            <tr className="border-b text-sm">
              <td className="py-2" />
              <th scope="col" className="truncate py-2 pl-3 font-medium text-neon">{me.name}</th>
              <th scope="col" className="truncate py-2 pl-3 font-medium text-pink">{rival.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {FACTS.map((label, i) => (
              <tr key={label}>
                <th scope="row" className="py-3 text-sm font-normal text-muted-foreground">{label}</th>
                <td className="py-3 pl-3 font-heading font-bold sm:text-xl">{mine[i]}</td>
                <td className="py-3 pl-3 font-heading font-bold sm:text-xl">{theirs[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {c.genres.length > 0 && (
        <Section title="Genre tug-of-war" note="The share of each person's finished shows in a genre. Bars pull towards whoever watches more of it.">
          <ul className="space-y-4">
            {c.genres.map((g) => {
              const width = `${(Math.abs(g.mine - g.theirs) / widest) * 100}%`;
              return (
                <li key={g.name}>
                  <p className="grid grid-cols-[3rem_1fr_3rem] text-sm">
                    <span><span className="sr-only">You </span>{g.mine}%</span><span className="text-center">{g.name}</span><span className="text-right"><span className="sr-only">Them </span>{g.theirs}%</span>
                  </p>
                  <div aria-hidden className="mt-1 grid h-2 grid-cols-2 bg-card">
                    <div className="flex justify-end border-r border-foreground">{g.mine > g.theirs && <i className="rounded-l-sm bg-neon" style={{ width }} />}</div>
                    <div className="flex">{g.theirs > g.mine && <i className="rounded-r-sm bg-pink" style={{ width }} />}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {c.endings.length > 0 && (
        <Section title="Opposite endings" note="One of you finished it. The other gave up.">
          <Shows items={c.endings.map((p) => ({ entry: p.mine, below: p.mine.status === "completed" ? "You finished, they dropped" : "They finished, you dropped" }))} />
        </Section>
      )}
      {c.forMe.length > 0 && (
        <Section title="Watch next" note={`${rival.name} gave these 8 or more, and you haven't started them.`}><Shows items={loved(c.forMe)} /></Section>
      )}
      {c.forThem.length > 0 && (
        <Section title={`Tell ${rival.name} to watch`} note="You gave these 8 or more, and they haven't started them."><Shows items={loved(c.forThem)} /></Section>
      )}
      {c.together.length > 0 && (
        <Section title="Watch together" note="On both of your plan-to-watch lists.">
          <Shows items={c.together.map((p) => ({ entry: p.mine, below: p.mine.anime.malScore ? `${p.mine.anime.malScore.toFixed(2)} on MyAnimeList` : null }))} />
        </Section>
      )}
    </div>
  );
}
