import { isCard, renderCard } from "@/lib/cards";
import { load } from "@/lib/load";

export async function GET(request: Request, { params }: RouteContext<"/[name]/card/[kind]">) {
  const { name, kind } = await params;
  const query = new URL(request.url).searchParams;
  const card = isCard(kind) ? await renderCard(kind, await load(name), Number(query.get("year")), query.get("adult") === "1") : null;
  return card ?? new Response("Not found", { status: 404 });
}
