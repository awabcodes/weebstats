"use client";

import { useActionState } from "react";
import { connectAction, type Result } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ConnectForm() {
  const [result, action, pending] = useActionState<Result, FormData>(connectAction, null);
  return (
    <form action={action} className="max-w-md space-y-3">
      <label htmlFor="username" className="block text-sm font-medium">MyAnimeList username</label>
      <div className="flex gap-2">
        <Input id="username" name="username" required minLength={2} maxLength={16} pattern="[A-Za-z0-9_\-]+"
          autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="connect-note" className="h-11 bg-card text-base" />
        <Button type="submit" disabled={pending} className="h-11 px-5">{pending ? "Reading list…" : "Read my list"}</Button>
      </div>
      <p id="connect-note" role="status" className={`text-sm ${result ? "text-destructive" : "text-muted-foreground"}`}>
        {result?.message ?? "Your list must be public. weebstats never asks for your password and never edits your list."}
      </p>
    </form>
  );
}
