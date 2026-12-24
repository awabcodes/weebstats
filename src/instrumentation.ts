export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ getDb }, { runWeeklyBackups }] = await Promise.all([import("./lib/db"), import("./lib/sync")]);
  const check = () => runWeeklyBackups(getDb()).catch((e) => console.error("Weekly backup failed", e));
  setInterval(check, 3_600_000).unref();
  void check();
}
