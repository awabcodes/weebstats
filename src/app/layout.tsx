import type { Metadata, Viewport } from "next";
import { Chakra_Petch, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const chakra = Chakra_Petch({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-chakra" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: { default: "weebstats", template: "%s · weebstats" },
  description: "Your MyAnimeList history as statistics, a yearly Replay and a backup you own.",
};
export const viewport: Viewport = { themeColor: "#120b18" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chakra.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
