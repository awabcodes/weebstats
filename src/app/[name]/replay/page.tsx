import Link from "next/link";
import { plural } from "@/lib/format";
import { load } from "@/lib/load";
import { byYear, isUndated } from "@/lib/stats";

export const metadata = { title: "Replay" };

export default async function Replays({ params }: PageProps<"/[name]/replay">) {
  const { name, list } = await load((await params).name);
  const years = byYear(list).filter((y) => y.count).reverse();
  const undated = list.filter(isUndated).length;
  return (
    <>
      <h1 className="text-4xl">{years.length ? "Pick a year to replay" : "No years to replay yet"}</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {years.length ? "Each Replay is built from the shows you finished that year." : "Replay needs finish dates. Add them to your completed shows on MyAnimeList, then sync."}
        {undated > 0 && ` ${plural(undated, "finished show")} with no finish date can't be placed in a year.`}
      </p>
      <ul className="mt-8 divide-y border-y">
        {years.map((y) => (
          <li key={y.year}>
            <Link href={`/${name}/replay/${y.year}`} className="flex items-baseline justify-between py-4 hover:text-pink">
              <b className="font-heading text-4xl">{y.year}</b><span className="text-sm text-muted-foreground">{plural(y.count, "show")}{y.top && `, mostly ${y.top}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
