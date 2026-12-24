"use client";

import { motion, MotionConfig, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { days, int, one, percent, plural } from "@/lib/format";
import type { Replay } from "@/lib/stats";
import type { Entry } from "@/lib/types";
import { City, type View } from "./city";
import { Cover } from "./cover";
import { Ranking } from "./ranking";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ease = [0.2, 0.8, 0.2, 1] as const;

type Slide = { id: string; kicker: string; big: string; note?: ReactNode; extra?: ReactNode; view?: View; covers?: Entry[] };

/** Largest size where the longest word fits `vw` of the screen and long titles stay near three lines. */
const size = (s: string, vw: number, vh: number) => {
  const chars = Math.max(4, Math.ceil(s.length / 3), ...s.split(" ").map((w) => w.length));
  return `min(${(vw / chars / 0.68).toFixed(1)}vw, ${vh}svh)`;
};

/** Only the slides this year has the data for. */
function buildSlides(r: Replay): Slide[] {
  const busiest = Math.max(...r.months);
  const month = r.months.indexOf(busiest);
  const [favourite] = r.favourites;
  const [genre] = r.genres;
  const [studio] = r.studios;
  const season = r.seasons.toSorted((a, b) => b.count - a.count)[0]!;
  const named = r.genres.reduce((n, g) => Math.max(n, g.count), 0);
  const topScore = Math.max(...r.scoreCounts.map((s) => s.count));
  const old = r.oldest && r.oldest.anime.releaseYear! < r.year - 1 ? r.oldest : null;
  const undatedMonths = r.count - r.months.reduce((n, m) => n + m, 0);
  const missing = undatedMonths ? ` ${undatedMonths === r.count ? "MyAnimeList has no finish month for any of them, so the city stays dark" : `${plural(undatedMonths, "show")} without a finish month can't be shown`}.` : "";
  const tied = <T,>(xs: T[], f: (x: T) => number) => xs.length > 1 && f(xs[0]!) === f(xs[1]!);
  const studioTie = tied(r.studios, (s) => s.count);
  const slides: (Slide | false | null | undefined)[] = [
    { id: "open", kicker: "Your year in anime", big: String(r.year), view: "full", note: `You finished ${plural(r.count, "show")}. ${busiest ? "Each lit window is one of them, in the month you finished it." : ""}${missing}` },
    { id: "time", kicker: "That took about", big: `${days(r.seconds)} days`, view: "full",
      note: `${plural(r.episodes, "episode")}, or roughly ${int(r.seconds / 3600)} hours.${r.undated ? ` ${plural(r.undated, "finished show")} with no finish date couldn't be placed in any year.` : ""}` },
    busiest > 1 && { id: "month", kicker: r.months.filter((n) => n === busiest).length > 1 ? "One of your busiest months was" : "Your busiest month was", big: MONTHS[month]!, view: { month }, note: `You finished ${plural(busiest, "show")}, ${percent(busiest, r.count)}% of the year.` },
    genre && { id: "genres", kicker: tied(r.genres, (g) => g.count) ? "Tied at the top was" : "You kept coming back to", big: genre.name, view: "low",
      extra: <Ranking bars={r.genres.slice(0, 5).map((g) => ({ label: g.name, value: g.count, text: plural(g.count, "show"), detail: g.score === null ? undefined : `${one(g.score)} average` }))} />,
      note: named > 1 ? "A show counts once in each of its genres." : undefined },
    favourite && { id: "favourite", kicker: tied(r.favourites, (e) => e.score) ? "Among your highest scores was" : "Your favourite was", big: favourite.anime.title, covers: [favourite],
      note: `You gave it ${favourite.score}.${favourite.anime.malScore ? ` MyAnimeList says ${favourite.anime.malScore.toFixed(2)}.` : ""}` },
    r.favourites.length >= 4 && { id: "top", kicker: "The rest of your top five", big: "Also great", covers: r.favourites.slice(1),
      extra: <ol className="divide-y divide-chart-2">{r.favourites.slice(1).map((e) => <li key={e.anime.id} className="flex justify-between gap-4 py-2"><span className="line-clamp-2">{e.anime.title}</span><b className="font-heading">{e.score}</b></li>)}</ol> },
    r.score !== null && { id: "scores", kicker: "Your average score was", big: one(r.score), view: "low",
      note: r.versusMal.gap === null ? undefined : `That's ${Math.abs(r.versusMal.gap).toFixed(1)} ${r.versusMal.gap < 0 ? "below" : "above"} MyAnimeList for the same shows.`,
      extra: (
        <ol className="flex h-36 items-end gap-1.5">
          {r.scoreCounts.map((s) => (
            <li key={s.score} className="flex h-full flex-1 flex-col justify-end text-center text-sm">
              <span className={s.count ? "" : "sr-only"}>{s.count}</span>
              <motion.i className="block origin-bottom rounded-t-sm bg-chart-4" style={{ height: `${(s.count / topScore) * 70}%` }} initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} transition={{ delay: 0.3 + s.score * 0.04, duration: 0.5, ease }} />
              <span className="border-t border-chart-2 pt-1 text-muted-foreground"><span className="sr-only">shows scored </span>{s.score}</span>
            </li>
          ))}
        </ol>
      ) },
    studio && { id: "studios", kicker: studioTie ? "No single favourite. You watched" : "The studio you watched most", big: studioTie ? plural(r.studios.length, "studio") : studio.name, view: "low",
      extra: <Ranking bars={r.studios.slice(0, 5).map((s) => ({ label: s.name, value: s.count, text: plural(s.count, "show") }))} />,
      note: season.count > 0 ? `${season.name} releases made up ${percent(season.count, r.count)}% of your year.` : undefined },
    old && { id: "oldest", kicker: `You went back to ${old.anime.releaseYear} for`, big: old.anime.title, covers: [old],
      note: r.newGenres.length ? `It's the oldest show you finished. You also tried ${r.newGenres.slice(0, 3).join(", ")} for the first time.` : "It's the oldest show you finished this year." },
    r.personality && { id: "personality", kicker: `In ${r.year} you were`, big: r.personality.name, view: "full", note: r.personality.why },
  ];
  return slides.filter((s): s is Slide => Boolean(s));
}

/** Each slide is at least one screen tall and grows if its content needs more, so nothing is cut off. */
const PAGE = "relative flex min-h-dvh snap-start snap-always flex-col";
/** Plays each time a slide scrolls into view, and fades it before it reaches the city. */
const appear = (delay = 0) => ({
  initial: { opacity: 0, y: 50 }, whileInView: { opacity: 1, y: 0 }, viewport: { amount: 0.2 }, transition: { duration: 0.6, delay, ease },
});

function Sky({ slide, first }: { slide: Slide; first: boolean }) {
  const roomy = !slide.extra;
  return (
    <section className={`${PAGE} items-center justify-center px-6 pt-16 text-center ${roomy ? "pb-[44svh] short:pb-6" : "pb-[14svh] short:pb-6"}`}>
      <motion.div {...appear()} className="flex w-full flex-col items-center">
        <p className="text-lg text-primary sm:text-2xl">{slide.kicker}</p>
        <h2 className="mt-2 leading-none" style={{ fontSize: size(slide.big, 86, roomy ? (slide.big.length > 12 ? 14 : 24) : 13) }}>{slide.big}</h2>
        {slide.extra && <div className="mt-8 w-full max-w-lg text-left">{slide.extra}</div>}
        {slide.note && <p className="mt-5 max-w-xl sm:text-lg">{slide.note}</p>}
        {first && <p className="mt-6 text-sm text-neon">Scroll to start</p>}
      </motion.div>
    </section>
  );
}

const SLANT = "[clip-path:polygon(0_0,100%_0,100%_84%,0_100%)] md:[clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]";

/** Named after the title cards either side of an ad break: a hard diagonal, with cover art filling the cut. */
function Eyecatch({ slide }: { slide: Slide }) {
  const art = "absolute top-0 right-0 h-[48svh] w-full md:h-full md:w-[60%]";
  return (
    <section className={`${PAGE} overflow-hidden bg-deep`}>
      <div className={`${art} ${SLANT} translate-y-1.5 bg-pink md:mr-2 md:translate-y-0`} />
      <div className={`${art} ${SLANT} flex gap-1 bg-background`}>
        {slide.covers!.map((e, i) => (
          <motion.div key={e.anime.id} className="h-full min-w-0 flex-1" initial={{ scale: 1.2 }} whileInView={{ scale: 1 }} transition={{ duration: 2.5, delay: i * 0.08, ease: "easeOut" }}>
            <Cover anime={e.anime} className="!aspect-auto h-full rounded-none object-[50%_25%]" />
          </motion.div>
        ))}
      </div>
      <motion.div {...appear(0.1)} className="relative mt-[48svh] flex flex-1 flex-col justify-center gap-3 px-6 py-6 md:mt-0 md:w-[44%] md:gap-5 md:py-16 md:pl-12">
        <p className="text-lg text-primary sm:text-2xl">{slide.kicker}</p>
        <h2 className="text-(length:--small) leading-none md:text-(length:--wide)" style={{ "--small": size(slide.big, 82, 7), "--wide": size(slide.big, 36, 15) } as CSSProperties}>{slide.big}</h2>
        {slide.extra}
        {slide.note && <p className="sm:text-lg">{slide.note}</p>}
      </motion.div>
    </section>
  );
}

function Finale({ r, name, adult, hasAdult, again }: { r: Replay; name: string; adult: boolean; hasAdult: boolean; again: () => void }) {
  const card = `/${name}/card/year?year=${r.year}${adult ? "&adult=1" : ""}`;
  const facts = [["Shows", int(r.count)], ["Episodes", int(r.episodes)], ["Hours", int(r.seconds / 3600)], ["Average score", one(r.score)], ["Top genre", r.genres[0]?.name ?? "–"], ["Studios", int(r.studios.length)]];
  return (
    <section className={`${PAGE} items-center justify-center px-6 pt-16 pb-[14svh] text-center short:pb-6`}>
      <motion.div {...appear()} className="flex w-full flex-col items-center">
        <h2 className="text-5xl sm:text-7xl">That was {r.year}</h2>
        <dl className="mt-8 grid w-full max-w-2xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
          {facts.map(([label, value]) => <div key={label}><dt className="text-sm text-primary">{label}</dt><dd className="font-heading text-2xl font-bold sm:text-3xl">{value}</dd></div>)}
        </dl>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href={card} download={`${name}-${r.year}.png`} className="rounded-md bg-pink px-5 py-3 font-medium text-primary-foreground hover:bg-pink/85">Save as an image</a>
          <button type="button" onClick={again} className="rounded-md border border-input px-5 py-3 hover:bg-deep">Watch again</button>
        </div>
        {hasAdult && (
          <p className="mt-5 text-sm text-primary">{adult ? "Adult titles can appear by name. " : "Adult titles count in the numbers but aren't named. "}
            <Link href={adult ? "?" : "?adult=1"} className="text-neon underline">{adult ? "Hide them" : "Show them"}</Link></p>
        )}
      </motion.div>
    </section>
  );
}

export function ReplayPlayer({ data, name, demo, adult, hasAdult }: { data: Replay; name: string; demo: boolean; adult: boolean; hasAdult: boolean }) {
  const slides = buildSlides(data);
  const last = slides.length; // the finale sits after the slides
  const [i, setI] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const still = useReducedMotion();
  const go = (n: number) => scroller.current?.children[n]?.scrollIntoView({ behavior: still ? "instant" : "smooth" });

  // A native modal dialog keeps keyboard focus inside and closes on Escape.
  // Focusing the scroller makes the arrow, space and page keys scroll it straight away.
  useEffect(() => {
    const el = scroller.current!;
    if (!dialog.current!.open) dialog.current!.showModal();
    el.focus();
    // The current slide is whichever one crosses the middle of the screen.
    const observer = new IntersectionObserver(
      (seen) => { for (const e of seen) if (e.isIntersecting) setI([...el.children].indexOf(e.target)); },
      { root: el, rootMargin: "-50% 0px -50% 0px" },
    );
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 bg-background" />
      <dialog ref={dialog} aria-label={`${data.year} Replay`} onCancel={(e) => { e.preventDefault(); router.push(`/${name}/replay`); }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-gradient-to-b from-background via-[#2a1540] to-chart-2 text-foreground">
        <City months={data.months} view={slides[i]?.view ?? "low"} className="h-[42svh] short:hidden" />
        <div ref={scroller} tabIndex={0} role="group" aria-label="Slides, scroll to move through them" className="absolute inset-0 snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none [scrollbar-width:none]">
          {slides.map((s, n) => (s.covers ? <Eyecatch key={s.id} slide={s} /> : <Sky key={s.id} slide={s} first={n === 0} />))}
          <Finale r={data} name={name} adult={adult} hasAdult={hasAdult} again={() => go(0)} />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-center gap-3 bg-background/85 px-4 py-1.5">
          <div className="flex flex-1 gap-1" role="group" aria-label="Jump to a slide">
            {Array.from({ length: last + 1 }, (_, n) => (
              <button key={n} type="button" onClick={() => go(n)} aria-label={`Slide ${n + 1} of ${last + 1}`} aria-current={n === i ? "true" : undefined} className="group flex-1 py-3">
                <span className={`block h-1 rounded-full transition-colors ${n <= i ? "bg-pink" : "bg-foreground/30 group-hover:bg-foreground/60"}`} />
              </button>
            ))}
          </div>
          {demo && <span className="text-xs text-neon">Demo</span>}
          <Link href={`/${name}/replay`} className="rounded-md px-3 py-2 text-sm hover:bg-deep">Close</Link>
        </div>
      </dialog>
    </MotionConfig>
  );
}
