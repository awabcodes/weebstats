export const int = (n: number) => Math.round(n).toLocaleString("en");
export const one = (n: number | null) => (n === null ? "–" : n.toFixed(1));
export const hours = (seconds: number) => seconds / 3600;
export const days = (seconds: number) => (seconds >= 864_000 ? int(seconds / 86_400) : (seconds / 86_400).toFixed(1));
export const plural = (n: number, word: string) => `${int(n)} ${word}${n === 1 ? "" : "s"}`;
export const when = (d: Date) => d.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
export const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
