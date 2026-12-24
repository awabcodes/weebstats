import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { toMalXml } from "@/lib/export";
import { snapshots } from "@/lib/schema";
import { findProfile, unpack } from "@/lib/sync";

export async function GET(request: Request, { params }: RouteContext<"/[name]/export/[id]">) {
  const { name, id } = await params;
  const db = getDb();
  const profile = findProfile(db, name);
  const shot = profile && db.select().from(snapshots)
    .where(and(eq(snapshots.profileId, profile.id), id === "latest" ? undefined : eq(snapshots.id, Number(id) || 0)))
    .orderBy(desc(snapshots.id)).get();
  if (!shot) return new Response("Not found", { status: 404 });

  const xml = new URL(request.url).searchParams.get("format") === "xml";
  const list = unpack(shot.payload);
  const file = `${profile.username}-${shot.takenAt.toISOString().slice(0, 10)}.${xml ? "xml" : "json"}`;
  return new Response(xml ? toMalXml(profile.username, list) : JSON.stringify({ username: profile.username, takenAt: shot.takenAt, entries: list }, null, 2), {
    headers: { "Content-Type": xml ? "application/xml" : "application/json", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" },
  });
}
