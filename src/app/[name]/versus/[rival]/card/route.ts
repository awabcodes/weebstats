import { renderVersusCard } from "@/lib/cards";
import { loadVersus } from "@/lib/load";

export async function GET(request: Request, { params }: RouteContext<"/[name]/versus/[rival]/card">) {
  const { name, rival } = await params;
  const versus = await loadVersus(name, rival);
  return renderVersusCard(versus.me, versus.rival, new URL(request.url).searchParams.get("adult") === "1");
}
