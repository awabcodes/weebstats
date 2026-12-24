"use client";

import type { ReactNode } from "react";

/** A plain GET form that applies itself when a menu changes. Works without JavaScript via Enter. */
export function Filters({ children }: { children: ReactNode }) {
  return (
    <form className="flex flex-wrap items-end gap-3" onChange={(e) => (e.target as HTMLElement).tagName === "SELECT" && e.currentTarget.requestSubmit()}>
      {children}
    </form>
  );
}
