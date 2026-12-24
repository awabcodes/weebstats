import Link from "next/link";
import { NavLinks } from "@/components/nav-links";
import { SyncButton } from "@/components/sync-button";
import { when } from "@/lib/format";
import { load } from "@/lib/load";

export default async function ProfileLayout({ children, params }: LayoutProps<"/[name]">) {
  const { name, demo, lastSync } = await load((await params).name);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b py-3">
        <Link href="/" className="font-heading text-lg font-bold">weebstats</Link>
        <div className="order-last w-full min-w-0 md:order-none md:w-auto"><NavLinks name={name} /></div>
        <div className="ml-auto">
          {demo ? <p className="rounded-sm border border-neon/50 px-2 py-1 text-xs text-neon">Demo: invented shows and numbers</p>
            : <SyncButton name={name} last={lastSync ? when(lastSync) : "never"} />}
        </div>
      </header>
      <main className="pt-10">{children}</main>
    </div>
  );
}
