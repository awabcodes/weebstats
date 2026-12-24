import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { ReplayPlayer } from "@/components/replay-player";
import { load } from "@/lib/load";
import { finishYear, replay } from "@/lib/stats";

export async function generateMetadata({ params }: PageProps<"/[name]/replay/[year]">) {
  return { title: `${(await params).year} Replay` };
}

export default async function ReplayPage({ params, searchParams }: PageProps<"/[name]/replay/[year]">) {
  const { name, year } = await params;
  const who = await load(name);
  const adult = (await searchParams).adult === "1";
  const data = replay(who.list, Number(year), { adult });
  if (!data.count) notFound();
  for (const e of [...data.favourites, data.oldest]) if (e?.anime.picture) preload(e.anime.picture, { as: "image" });
  return <ReplayPlayer data={data} name={who.name} demo={who.demo} adult={adult} hasAdult={who.list.some((e) => e.anime.adult && finishYear(e) === data.year)} />;
}
