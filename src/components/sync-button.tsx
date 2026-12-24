"use client";

import { useActionState } from "react";
import { syncAction, type Result } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function SyncButton({ name, last }: { name: string; last: string }) {
  const [result, run, pending] = useActionState<Result>(() => syncAction(name), null);
  return (
    <form action={run} className="flex items-center gap-3">
      <p role="status" className={`max-w-72 text-right text-xs ${result?.ok === false ? "text-destructive" : "text-muted-foreground"}`}>
        {pending ? "Reading MyAnimeList…" : (result?.message ?? `Synced ${last}`)}
      </p>
      <Button type="submit" size="sm" variant="secondary" disabled={pending}>Sync now</Button>
    </form>
  );
}
