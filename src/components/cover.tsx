import type { Anime } from "@/lib/types";

const DEEP = ["#4c2365", "#33204a", "#5d3479"];
const LIT = ["#e08bc0", "#7ccad6", "#c4a4da", "#9e7eb5"];

/** Cover art, or a simple drawn poster when there is none (always the case in the demo). */
export function Cover({ anime: { id, picture }, className = "" }: { anime: Pick<Anime, "id" | "picture">; className?: string }) {
  const box = `aspect-[2/3] w-full rounded-sm bg-deep object-cover ${className}`;
  if (picture)
    // eslint-disable-next-line @next/next/no-img-element -- MyAnimeList's CDN already serves a suitable size
    return <img src={picture} alt="" loading="lazy" className={box} />;
  const sky = DEEP[id % 3]!;
  const sun = LIT[id % 4]!;
  const x = 20 + ((id * 37) % 60);
  return (
    <svg aria-hidden viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" className={box}>
      <rect width="100" height="150" fill={sky} />
      <circle cx={x} cy={45 + (id % 5) * 7} r={16 + (id % 4) * 5} fill={sun} />
      <path d={`M0 ${95 + (id % 3) * 8} L${x} ${78 + (id % 4) * 6} L100 ${100 + (id % 5) * 4} V150 H0Z`} fill="#7f5d99" />
      <path d={`M0 ${120 - (id % 4) * 4} L${100 - x} ${104 + (id % 3) * 6} L100 ${122 - (id % 3) * 5} V150 H0Z`} fill="#1c1226" />
    </svg>
  );
}
