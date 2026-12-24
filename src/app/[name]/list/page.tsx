import { Filters } from "@/components/filters";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { plural } from "@/lib/format";
import { load } from "@/lib/load";
import { byGenre, byStudio, FORMAT_NAMES } from "@/lib/stats";
import type { Entry } from "@/lib/types";

export const metadata = { title: "List" };

const STATUS = { watching: "Watching", completed: "Completed", on_hold: "On hold", dropped: "Dropped", plan_to_watch: "Plan to watch" };
const byTitle = (a: Entry, b: Entry) => a.anime.title.localeCompare(b.anime.title);
const SORTS: Record<string, [string, (a: Entry, b: Entry) => number]> = {
  finished: ["Recently finished", (a, b) => (b.finishDate ?? "").localeCompare(a.finishDate ?? "")],
  title: ["Title", byTitle],
  score: ["Your score", (a, b) => b.score - a.score],
  mal: ["MyAnimeList score", (a, b) => (b.anime.malScore ?? 0) - (a.anime.malScore ?? 0)],
  release: ["Newest release", (a, b) => (b.anime.releaseYear ?? 0) - (a.anime.releaseYear ?? 0)],
  progress: ["Episodes watched", (a, b) => b.progress - a.progress],
};

function Pick({ name, label, value, options, any }: { name: string; label: string; value: string; options: [string, string][]; any?: string }) {
  return (
    <label className="text-xs text-muted-foreground">{label}
      <select key={value} name={name} defaultValue={value} className="field mt-1 block max-w-44 text-foreground">
        {any && <option value="">{any}</option>}
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

export default async function List({ params, searchParams }: PageProps<"/[name]/list">) {
  const { list, demo } = await load((await params).name);
  const query = await searchParams;
  const get = (k: string) => (typeof query[k] === "string" ? query[k] : "");
  const [q, status, genre, studio, format, min] = ["q", "status", "genre", "studio", "format", "min"].map(get) as [string, string, string, string, string, string];
  const sort = Object.hasOwn(SORTS, get("sort")) ? get("sort") : "finished";
  const needle = q.trim().toLowerCase();
  const found = list
    .filter((e) =>
      (!needle || `${e.anime.title}\n${e.anime.titleEnglish ?? ""}`.toLowerCase().includes(needle)) &&
      (!status || e.status === status) && (!genre || e.anime.genres.includes(genre)) &&
      (!studio || e.anime.studios.includes(studio)) && (!format || e.anime.format === format) && e.score >= Number(min || 0))
    .sort((a, b) => SORTS[sort]![1](a, b) || byTitle(a, b));
  const names = (xs: { name: string }[]) => xs.map((x) => x.name).sort().map((n): [string, string] => [n, n]);

  return (
    <>
      <h1 className="mb-6 text-4xl">Your list</h1>
      <Filters>
        <label className="grow text-xs text-muted-foreground">Title
          <Input type="search" name="q" key={q} defaultValue={q} className="mt-1 h-10 min-w-40 bg-card text-foreground" />
        </label>
        <Pick name="status" label="Status" value={status} any="Any" options={Object.entries(STATUS)} />
        <Pick name="genre" label="Genre" value={genre} any="Any" options={names(byGenre(list))} />
        <Pick name="studio" label="Studio" value={studio} any="Any" options={names(byStudio(list))} />
        <Pick name="format" label="Format" value={format} any="Any" options={[...new Set(list.map((e) => e.anime.format))].map((f) => [f, FORMAT_NAMES[f] ?? "Other"])} />
        <Pick name="min" label="Your score" value={min} any="Any" options={[9, 8, 7, 6, 5].map((n) => [String(n), `${n} or more`])} />
        <Pick name="sort" label="Sort by" value={sort} options={Object.entries(SORTS).map(([k, [text]]) => [k, text])} />
        <Button type="submit" variant="secondary" className="h-10">Search</Button>
      </Filters>
      <p className="note mt-6" role="status">{plural(found.length, "show")}</p>
      {found.length === 0 ? <p className="mt-4 rounded-md border p-6">Nothing matches these filters. Set one back to Any to widen the search.</p> : (
        <Table className="mt-2">
          <TableHeader><TableRow>{["Title", "Status", "You", "MAL", "Episodes", "Finished"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {found.map((e) => (
              <TableRow key={e.anime.id}>
                <TableCell className="min-w-56 whitespace-normal">
                  {demo ? <span className="font-medium">{e.anime.title}</span>
                    : <a href={`https://myanimelist.net/anime/${e.anime.id}`} target="_blank" rel="noreferrer" className="font-medium hover:text-neon">{e.anime.title}</a>}
                  <p className="text-xs text-muted-foreground">{[FORMAT_NAMES[e.anime.format], e.anime.releaseYear, e.anime.studios[0]].filter(Boolean).join(" · ")}</p>
                </TableCell>
                <TableCell>{STATUS[e.status]}</TableCell>
                <TableCell className="font-heading font-bold">{e.score || "–"}</TableCell>
                <TableCell className="text-muted-foreground">{e.anime.malScore?.toFixed(2) ?? "–"}</TableCell>
                <TableCell>{e.progress}/{e.anime.episodes || "?"}</TableCell>
                <TableCell className="text-muted-foreground">{e.finishDate ?? "–"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
