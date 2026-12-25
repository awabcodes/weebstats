// Preloaded into the test server only. Answers for api.myanimelist.net so tests never touch the real one.
const real = globalThis.fetch;
let reads = 0;
const show = (i, over = {}) => ({
  node: { id: i, title: `Test Show ${i}`, media_type: "tv", num_episodes: 12, average_episode_duration: 1440, mean: 7.5, nsfw: i === 3 ? "black" : "white",
    genres: [{ name: i % 2 ? "Drama" : "Action" }], studios: [{ name: "Test Studio" }], start_season: { year: 2024, season: "spring" } },
  list_status: { status: "completed", score: (i % 10) + 1, num_episodes_watched: 12, finish_date: `2024-${String((i % 12) + 1).padStart(2, "0")}-10`, ...over },
});
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname !== "api.myanimelist.net") return real(input, init);
  const user = url.pathname.split("/")[3];
  if (user === "privatelist") return new Response("{}", { status: 403 });
  // Ranks every show the opposite way round to tester.
  if (user === "nemesis") return Response.json({ data: Array.from({ length: 20 }, (_, i) => show(i + 1, { score: 10 - ((i + 1) % 10) })), paging: {} });
  if (user !== "tester") return new Response("{}", { status: 404 });
  const data = Array.from({ length: 14 }, (_, i) => show(i + 1));
  data.push(show(15, { finish_date: undefined }));
  if (reads++ > 0) data.push(show(16, { status: "watching", finish_date: undefined, num_episodes_watched: 3 }));
  return Response.json({ data, paging: {} });
};
