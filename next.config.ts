import type { NextConfig } from "next";

const config: NextConfig = {
  // Docker only: a standalone server runs from its own folder, which would move ./data inside .next.
  output: process.env.STANDALONE ? "standalone" : undefined,
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*", "./assets/**/*"] },
  outputFileTracingExcludes: { "/**": ["./data/**/*", "./e2e/**/*"] },
};

export default config;
