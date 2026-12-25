import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { days, int, one, percent, plural } from "./format";
import { allTimePersonality, byGenre, compare, favourites, matchVerdict, publicOnly, replay, scoreCounts, totals } from "./stats";
import type { Anime, Entry } from "./types";

export const CARDS = { stats: "All-time stats", top: "Top 10", genres: "Favourite genres", scores: "How I score", personality: "Anime personality", year: "Year in anime" };
export type CardKind = keyof typeof CARDS;
export const isCard = (k: string): k is CardKind => Object.hasOwn(CARDS, k);

const C = { bg: "#120b18", deep: "#4c2365", mid: "#7f5d99", soft: "#9e7eb5", light: "#c4a4da", text: "#efe6f5", pink: "#e08bc0", neon: "#7ccad6" };
const W = 1080;
const H = 1350;
const font = (w: string) => readFile(path.join(/* turbopackIgnore: true */ process.cwd(), "assets", `ChakraPetch-${w}.ttf`));

/** Cover art as a data URL, or null if MyAnimeList's CDN is slow, so a card always renders. */
async function art(a: Anime): Promise<string | null> {
  if (!a.picture || !/^https:\/\/([a-z0-9-]+\.)*myanimelist\.net\//.test(a.picture)) return null;
  try {
    // The card renderer can't draw WebP; MyAnimeList serves the same cover as JPEG.
    const res = await fetch(a.picture.replace(/\.webp$/, ".jpg"), { signal: AbortSignal.timeout(6000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function Bars({ rows }: { rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: rows.length > 8 ? 12 : 26, width: "100%" }}>
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: rows.length > 8 ? 32 : 38 }}>
            <span>{r.label}</span><span style={{ color: C.light }}>{r.text}</span>
          </div>
          <div style={{ display: "flex", height: 16, marginTop: 8, borderRadius: 3, background: C.soft, width: `${(r.value / max) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}

const Facts = ({ facts }: { facts: [string, string][] }) => (
  <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
    {facts.map(([label, value]) => (
      <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: `2px solid ${C.deep}`, padding: "20px 0" }}>
        <span style={{ fontSize: 36, color: C.light }}>{label}</span><span style={{ fontSize: 60, fontWeight: 700 }}>{value}</span>
      </div>
    ))}
  </div>
);

async function body(kind: CardKind, list: Entry[], year: number, adult: boolean): Promise<{ title: string; content: React.ReactNode } | null> {
  const shown = adult ? list : publicOnly(list);
  const done = shown.filter((e) => e.status === "completed");
  if (kind === "stats") {
    const t = totals(list, { rewatches: true });
    return { title: `${days(t.seconds)} days of anime`, content: <Facts facts={[
      ["Finished", int(list.filter((e) => e.status === "completed").length)], ["Episodes", int(t.episodes)],
      ["Hours (estimated)", int(t.seconds / 3600)], ["Average score", one(t.score)], ["Top genre", byGenre(done)[0]?.name ?? "–"]]} /> };
  }
  if (kind === "top") {
    const top = favourites(shown, 10);
    if (!top.length) return null;
    const covers = (await Promise.all(top.slice(0, 3).map((e) => art(e.anime)))).filter((c) => c !== null);
    return { title: "My top 10", content: (
      <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
        {covers.length > 0 && <div style={{ display: "flex", gap: 24, marginBottom: 30 }}>{covers.map((c, i) => <img key={i} src={c} alt="" width={210} height={315} style={{ objectFit: "cover", borderRadius: 6 }} />)}</div>}
        {top.map((e) => (
          <div key={e.anime.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 34, borderTop: `2px solid ${C.deep}`, padding: "9px 0" }}>
            <span>{cut(e.anime.title, 44)}</span><span style={{ color: C.light }}>{e.score}</span>
          </div>
        ))}
      </div>) };
  }
  if (kind === "genres") {
    const genres = byGenre(done).slice(0, 8);
    return genres.length ? { title: "What I watch", content: <Bars rows={genres.map((g) => ({ label: g.name, value: g.count, text: plural(g.count, "show") }))} /> } : null;
  }
  if (kind === "scores") {
    const n = list.filter((e) => e.score > 0).length;
    return n ? { title: `My average is ${one(totals(list).score)}`, content: <Bars rows={scoreCounts(list).reverse().map((s) => ({ label: String(s.score), value: s.count, text: `${percent(s.count, n)}%` }))} /> } : null;
  }
  if (kind === "personality") {
    const p = allTimePersonality(shown);
    return p && { title: p.name, content: <div style={{ display: "flex", fontSize: 64, lineHeight: 1.25, color: C.light }}>{p.why}</div> };
  }
  const r = replay(list, year, { adult });
  return r.count ? { title: `My ${year} in anime`, content: <Facts facts={[
    ["Finished", plural(r.count, "show")], ["Episodes", int(r.episodes)], ["Hours (estimated)", int(r.seconds / 3600)], ["Average score", one(r.score)],
    ["Top genre", r.genres[0]?.name ?? "–"], ...(r.favourites[0] ? [["Favourite", cut(r.favourites[0].anime.title, 20)] as [string, string]] : [])]} /> } : null;
}

type Look = { background?: string; color?: string };

async function draw(title: string, content: React.ReactNode, by: string, { background = C.bg, color = C.text }: Look = {}) {
  const [bold, medium] = await Promise.all([font("Bold"), font("Medium")]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background, color: C.text, fontFamily: "Chakra", fontWeight: 500 }}>
      <div style={{ display: "flex", fontSize: title.length > 22 ? 84 : 108, lineHeight: 1, fontWeight: 700, color }}>{title}</div>
      {content}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: C.light }}>
        <span>{by}</span><span>weebstats</span>
      </div>
    </div>,
    { width: W, height: H, headers: { "Cache-Control": "no-store" }, fonts: [{ name: "Chakra", data: bold, weight: 700 }, { name: "Chakra", data: medium, weight: 500 }] },
  );
}

type Who = { name: string; demo: boolean; list: Entry[] };
const DEMO_BY = "Demo: invented data";

export async function renderCard(kind: CardKind, who: Who, year: number, adult: boolean) {
  const card = await body(kind, who.list, year, adult);
  if (!card) return null;
  return draw(card.title, card.content, who.demo ? DEMO_BY : who.name, { background: kind === "personality" ? C.deep : C.bg, color: kind === "year" ? C.pink : C.text });
}

export async function renderVersusCard(me: Who, rival: { name: string; list: Entry[] }, adult: boolean) {
  const c = compare(me.list, rival.list, { adult });
  const rows = ([["Biggest fight", c.fights[0]], ["Loved by both", c.common[0]]] as const).flatMap(([label, p]) => (p ? [{ label, ...p }] : []));
  const covers = await Promise.all(rows.map((r) => art(r.mine.anime)));
  return draw(
    c.match === null ? "Taste match: too soon to say" : `${c.match}% taste match`,
    <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 60, fontWeight: 700, lineHeight: 1.15, marginBottom: 40 }}>
        <span style={{ color: C.neon }}>{me.name}</span><span style={{ color: C.pink }}>{`vs ${rival.name}`}</span>
      </div>
      {c.match !== null && <div style={{ display: "flex", fontSize: 40, color: C.light, marginBottom: 40 }}>{`${matchVerdict(c.match)}, over ${plural(c.scored, "show")} we both scored`}</div>}
      {rows.map((r, i) => (
        <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 32, borderTop: `2px solid ${C.deep}`, padding: "28px 0" }}>
          {covers[i] && <img src={covers[i]} alt="" width={140} height={210} style={{ objectFit: "cover", borderRadius: 6 }} />}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: 32, color: C.light }}>{r.label}</span>
            <span style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.15 }}>{cut(r.mine.anime.title, 48)}</span>
            <div style={{ display: "flex", gap: 24, fontSize: 48, fontWeight: 700, marginTop: 8 }}>
              <span style={{ color: C.neon }}>{String(r.mine.score)}</span><span style={{ color: C.pink }}>{String(r.theirs.score)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>,
    me.demo ? DEMO_BY : me.name,
  );
}
