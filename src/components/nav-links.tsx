"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["", "Overview"], ["/charts", "Charts"], ["/list", "List"], ["/replay", "Replay"], ["/versus", "Versus"], ["/share", "Share"], ["/backups", "Backups"]] as const;

export function NavLinks({ name }: { name: string }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
      {LINKS.map(([to, label]) => {
        const href = `/${name}${to}`;
        const on = to ? path.startsWith(href) : path === href;
        return (
          <Link key={to} href={href} aria-current={on ? "page" : undefined}
            className="shrink-0 border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-neon aria-[current=page]:text-foreground">
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
