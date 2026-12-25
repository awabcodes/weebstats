"use client";

import { useActionState } from "react";
import { addRivalAction, removeRivalAction, updateRivalAction, type Result } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddRival({ name }: { name: string }) {
  const [result, action, pending] = useActionState<Result, FormData>(addRivalAction.bind(null, name), null);
  return (
    <form action={action} className="max-w-md space-y-3">
      <label htmlFor="rival" className="block text-sm font-medium">Their MyAnimeList username</label>
      <div className="flex gap-2">
        <Input id="rival" name="username" required minLength={2} maxLength={16} pattern="[A-Za-z0-9_\-]+"
          autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="rival-note" className="h-11 bg-card text-base" />
        <Button type="submit" disabled={pending} className="h-11 px-5">{pending ? "Reading list…" : "Compare"}</Button>
      </div>
      <p id="rival-note" role="status" className={`text-sm ${result ? "text-destructive" : "text-muted-foreground"}`}>
        {result?.message ?? "Any public list works. They won't be told, and only the latest copy of their list is kept."}
      </p>
    </form>
  );
}

export function RivalControls({ name, rival, read }: { name: string; rival: string; read: string }) {
  const [result, update, pending] = useActionState<Result>(() => updateRivalAction(rival), null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="status" className={`mr-2 text-sm ${result?.ok === false ? "text-destructive" : "text-muted-foreground"}`}>
        {pending ? "Reading MyAnimeList…" : result?.ok === false ? result.message : `${rival}'s list was read ${read}`}
      </p>
      <form action={update}><Button type="submit" size="sm" variant="secondary" disabled={pending}>Update</Button></form>
      <form action={removeRivalAction.bind(null, name, rival)}><Button type="submit" size="sm" variant="ghost" disabled={pending}>Remove</Button></form>
    </div>
  );
}
