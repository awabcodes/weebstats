import Link from "next/link";
import { CARDS, type CardKind } from "@/lib/cards";
import { load } from "@/lib/load";
import { allTimePersonality, publicOnly, replayYears } from "@/lib/stats";

export const metadata = { title: "Share" };

export default async function Share({ params, searchParams }: PageProps<"/[name]/share">) {
  const { name, list } = await load((await params).name);
  const adult = (await searchParams).adult === "1";
  const hidden = list.length - publicOnly(list).length;
  const shown = adult ? list : publicOnly(list);
  const [year] = replayYears(list);
  const has: Record<CardKind, boolean> = {
    stats: list.length > 0, top: shown.some((e) => e.score > 0), genres: shown.some((e) => e.status === "completed" && e.anime.genres.length > 0),
    scores: list.some((e) => e.score > 0), personality: allTimePersonality(shown) !== null, year: year !== undefined,
  };
  const kinds = (Object.keys(CARDS) as CardKind[]).filter((k) => has[k]);

  return (
    <>
      <h1 className="text-4xl">Cards to share</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Save any card as a PNG. Nothing is posted or made public for you.</p>
      {hidden > 0 && (
        <p className="note mt-3">
          {adult ? "Adult titles can appear on these cards. " : "Adult titles are kept off these cards. "}
          <Link href={adult ? "?" : "?adult=1"} scroll={false} className="text-neon underline">{adult ? "Hide them" : "Allow them"}</Link>
        </p>
      )}
      {!kinds.length && <p className="mt-8 rounded-md border p-6">There&apos;s nothing to put on a card yet. Sync a list with some finished shows first.</p>}
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {kinds.map((k) => {
          const src = `/${name}/card/${k}?year=${year ?? ""}${adult ? "&adult=1" : ""}`;
          return (
            <li key={k}>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated on request */}
              <img src={src} alt={`${CARDS[k]} card`} width={1080} height={1350} loading="lazy" className="h-auto w-full rounded-md border" />
              <p className="mt-3 flex justify-between text-sm"><span>{CARDS[k]}</span><a href={src} download={`${name}-${k}.png`} className="text-neon hover:underline">Save PNG</a></p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
