import Link from "next/link";
import { City } from "@/components/city";
import { ConnectForm } from "@/components/connect-form";
import { Cover } from "@/components/cover";
import { getDb } from "@/lib/db";
import { connectedProfile } from "@/lib/load";
import { replay, replayYears } from "@/lib/stats";
import { listEntries } from "@/lib/sync";

// Drawings only, for before a list is connected. They stand for no real or invented person.
const SCENE = [5, 3, 8, 4, 6, 10, 3, 7, 5, 9, 4, 6];
const SHADES = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
const STACKS = [3, 5, 4, 7, 6, 9, 8];

export default async function Home() {
  const profile = await connectedProfile();
  const list = profile ? listEntries(getDb(), profile.id) : [];
  const [year] = replayYears(list);
  const latest = year ? replay(list, year) : null;
  const covers = latest?.favourites.slice(0, 3).map((e) => e.anime) ?? [];

  return (
    <main>
      <section className="relative flex min-h-svh flex-col overflow-hidden bg-gradient-to-b from-background via-[#2a1540] to-chart-2">
        <City months={latest?.months ?? SCENE} letters={latest !== null} className="h-[40svh] short:hidden" />
        <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
          <span className="font-heading text-lg font-bold">weebstats</span>
          <Link href="/demo" className="text-sm text-neon hover:underline">See the demo</Link>
        </header>
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pb-[42svh] short:pb-8">
          <h1 className="max-w-4xl text-5xl leading-none sm:text-7xl lg:text-8xl">Your anime years, lit up.</h1>
          {profile ? (
            <>
              <p className="mt-5 max-w-xl text-lg">{latest ? `This is ${year}. Every lit window is a show ${profile.username} finished that month.` : `${profile.username}'s list is connected.`}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={`/${profile.username}`} className="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground hover:bg-primary/85">Open {profile.username}&apos;s stats</Link>
                {latest && <Link href={`/${profile.username}/replay/${year}`} className="rounded-md bg-pink px-5 py-3 font-medium text-primary-foreground hover:bg-pink/85">Play the {year} Replay</Link>}
              </div>
            </>
          ) : (
            <>
              <p className="mt-5 max-w-xl text-lg">See your whole MyAnimeList history as charts and a yearly Replay, with a backup that stays on your own machine.</p>
              <div className="mt-7"><ConnectForm /></div>
            </>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-x-6 gap-y-14 px-4 py-24 md:grid-cols-5">
        <div className="md:col-span-3">
          <div aria-hidden className="flex h-64 items-end gap-3 border-b pb-1">
            {STACKS.map((n, x) => (
              <div key={x} className="grid flex-1 grid-cols-2 gap-1">
                {Array.from({ length: n * 2 }, (_, i) => <i key={i} className={`h-5 rounded-[2px] ${SHADES[(x * 3 + i * 7 + (i % 3)) % 5]}`} />)}
              </div>
            ))}
          </div>
          <h2 className="mt-6">Every show gets its own block</h2>
          <p className="mt-2 max-w-md text-muted-foreground">Years stack up side by side, shaded by the scores you gave. Then dig into genres, studios, seasons and where you disagree with everyone else.</p>
        </div>
        <div className="md:col-span-2">
          <div aria-hidden className="cut relative h-64 overflow-hidden bg-deep">
            <div className="absolute inset-0 bg-pink [clip-path:polygon(37%_0,100%_0,100%_100%,17%_100%)]" />
            <div className="absolute inset-0 flex gap-1 bg-background [clip-path:polygon(39%_0,100%_0,100%_100%,19%_100%)]">
              {(covers.length ? covers : [{ id: 9, picture: null }, { id: 14, picture: null }, { id: 23, picture: null }]).map((a) => <div key={a.id} className="h-full flex-1"><Cover anime={a} className="!aspect-auto h-full rounded-none" /></div>)}
            </div>
          </div>
          <h2 className="mt-6">Scroll back through a year</h2>
          <p className="mt-2 max-w-md text-muted-foreground">Replay turns each year into a full-screen story, and ends with a card you can save.</p>
        </div>
        <div className="border-t pt-10 md:col-span-5 md:flex md:items-end md:justify-between md:gap-12">
          <div>
            <h2>Your list, kept safe</h2>
            <p className="mt-2 max-w-md text-muted-foreground">weebstats checks your list every week and saves a copy when it changes. Download any copy in the format MyAnimeList imports.</p>
          </div>
          <div aria-hidden className="mt-8 flex flex-1 items-end gap-1.5 md:mt-0 md:max-w-lg">
            {Array.from({ length: 26 }, (_, i) => <i key={i} className={`flex-1 rounded-t-[2px] ${[0, 4, 5, 9, 14, 17, 18, 25].includes(i) ? "bg-neon" : "bg-chart-1"}`} style={{ height: 20 + i * 2.4 }} />)}
          </div>
        </div>
      </section>
    </main>
  );
}
