"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { DEMO } from "@/lib/demo";
import { MalError } from "@/lib/mal";
import { connect, findProfile, findRival, removeRival, saveRival, syncNow } from "@/lib/sync";

export type Result = { ok: boolean; message: string } | null;

const fail = (e: unknown): Result => {
  if (e instanceof MalError) return { ok: false, message: e.message };
  console.error(e);
  return { ok: false, message: "Something went wrong. Check the server log for details." };
};

export async function connectAction(_: Result, form: FormData): Promise<Result> {
  const username = String(form.get("username") ?? "").trim();
  if (username.toLowerCase() === DEMO) return { ok: false, message: "That name is reserved for the demo." };
  let name: string;
  try {
    name = (await connect(getDb(), username)).username;
  } catch (e) {
    return fail(e);
  }
  redirect(`/${name}`);
}

export async function syncAction(username: string): Promise<Result> {
  try {
    const profile = findProfile(getDb(), String(username));
    if (!profile) return { ok: false, message: "That profile isn't connected." };
    const r = await syncNow(getDb(), profile);
    revalidatePath("/", "layout");
    const changed = r.added + r.updated + r.removed;
    return { ok: true, message: changed ? `${r.added} new, ${r.updated} changed, ${r.removed} removed` : "Already up to date" };
  } catch (e) {
    revalidatePath("/", "layout");
    return fail(e);
  }
}

export async function addRivalAction(name: string, _: Result, form: FormData): Promise<Result> {
  const profile = findProfile(getDb(), String(name));
  if (!profile) return { ok: false, message: "That profile isn't connected." };
  let rival: string;
  try {
    rival = await saveRival(getDb(), String(form.get("username") ?? "").trim());
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/", "layout");
  redirect(`/${profile.username}/versus/${rival}`);
}

export async function updateRivalAction(rival: string): Promise<Result> {
  try {
    if (!findRival(getDb(), String(rival))) return { ok: false, message: "That rival has been removed." };
    await saveRival(getDb(), String(rival));
    revalidatePath("/", "layout");
    return { ok: true, message: "Up to date" };
  } catch (e) {
    return fail(e);
  }
}

export async function removeRivalAction(name: string, rival: string): Promise<void> {
  const profile = findProfile(getDb(), String(name));
  if (!profile) return;
  removeRival(getDb(), String(rival));
  revalidatePath("/", "layout");
  redirect(`/${profile.username}/versus`);
}
