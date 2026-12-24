import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { int, plural, when } from "@/lib/format";
import { listSnapshots, load } from "@/lib/load";

export const metadata = { title: "Backups" };

const Downloads = ({ name, id }: { name: string; id: number | "latest" }) => (
  <span className="flex gap-4">
    <a className="text-neon hover:underline" href={`/${name}/export/${id}?format=xml`} download>MAL XML</a>
    <a className="text-neon hover:underline" href={`/${name}/export/${id}?format=json`} download>JSON</a>
  </span>
);

export default async function Backups({ params }: PageProps<"/[name]/backups">) {
  const who = await load((await params).name);
  if (who.demo) return <><h1 className="text-4xl">Backups</h1><p className="mt-3 max-w-xl text-muted-foreground">The demo has nothing to back up. With your own list connected, every change is kept here and can be downloaded.</p></>;
  const shots = listSnapshots(who.profile.id);
  const good = who.log.find((r) => r.ok);
  const last = who.log[0];

  return (
    <>
      <h1 className="text-4xl">{plural(who.list.length, "show")} backed up</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        weebstats checks your list every week, and whenever you sync. A new copy is saved only when something changed, and old copies are never deleted.
        {good && ` Last checked ${when(good.at)}.`}
      </p>
      {last && !last.ok && <p role="alert" className="mt-5 rounded-md border border-destructive/60 p-4 text-sm">The last check, on {when(last.at)}, failed. {last.error}</p>}
      <section className="mt-10">
        <h2>Putting a copy back</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Download the MAL XML file and upload it on <a className="text-neon underline" href="https://myanimelist.net/import.php" target="_blank" rel="noreferrer">MyAnimeList&apos;s import page</a>. weebstats can&apos;t change your list itself.</p>
      </section>
      <section className="mt-10">
        <h2>Saved copies</h2>
        <Table className="mt-3">
          <TableHeader><TableRow><TableHead>Taken</TableHead><TableHead>Shows</TableHead><TableHead>Saved by</TableHead><TableHead>Download</TableHead></TableRow></TableHeader>
          <TableBody>{shots.map((s) => (
            <TableRow key={s.id}><TableCell>{when(s.takenAt)}</TableCell><TableCell>{int(s.entryCount)}</TableCell><TableCell>{s.reason === "sync" ? "Sync" : "Weekly backup"}</TableCell><TableCell><Downloads name={who.name} id={s.id} /></TableCell></TableRow>
          ))}</TableBody>
        </Table>
      </section>
      <section className="mt-10">
        <h2>Recent checks</h2>
        <Table className="mt-3">
          <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Type</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
          <TableBody>{who.log.map((r) => (
            <TableRow key={r.id}><TableCell>{when(r.at)}</TableCell><TableCell>{r.reason === "sync" ? "Sync" : "Weekly backup"}</TableCell>
              <TableCell className="whitespace-normal">{!r.ok ? <span className="text-destructive">Failed: {r.error}</span> : r.reason === "weekly" ? "List read" : `${r.added} new, ${r.updated} changed, ${r.removed} removed`}</TableCell></TableRow>
          ))}</TableBody>
        </Table>
      </section>
    </>
  );
}
