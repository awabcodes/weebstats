import Link from "next/link";
import { AddRival } from "@/components/rival-forms";
import { DEMO_RIVAL } from "@/lib/demo";
import { when } from "@/lib/format";
import { listRivals, load } from "@/lib/load";

export const metadata = { title: "Versus" };

export default async function Versus({ params }: PageProps<"/[name]/versus">) {
  const { name, demo } = await load((await params).name);
  const rivals = demo ? [{ name: DEMO_RIVAL, readAt: null }] : listRivals();
  return (
    <>
      <h1 className="text-4xl">Compare your taste</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">See how alike you are, which shows you&apos;d fight over, and what to watch next.</p>
      <div className="mt-8">
        {demo ? <p className="note">The demo comes with one invented rival. With your own list connected, you can pick anyone with a public list.</p> : <AddRival name={name} />}
      </div>
      {rivals.length > 0 && (
        <section className="mt-12">
          <h2>Your rivals</h2>
          <ul className="mt-5 divide-y border-y">
            {rivals.map((r) => (
              <li key={r.name}>
                <Link href={`/${name}/versus/${r.name}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-4 hover:text-pink">
                  <b className="font-heading text-2xl">{r.name}</b>
                  <span className="text-sm text-muted-foreground">{r.readAt ? `List read ${when(r.readAt)}` : "Invented"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
