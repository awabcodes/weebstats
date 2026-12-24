import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Every run gets its own empty database, never ./data.
process.env.E2E_DATA ??= mkdtempSync(path.join(tmpdir(), "weebstats-e2e-"));
const server = (port: number, env: Record<string, string>) => ({
  command: `pnpm exec next start -p ${port}`,
  port,
  reuseExistingServer: false,
  env: { NODE_OPTIONS: `--import ${path.resolve("e2e/fake-mal.mjs")}`, MAL_CLIENT_ID: "test", ...env },
});

export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4310", launchOptions: { executablePath: process.env.CHROMIUM } },
  webServer: [
    server(4310, { DATA_DIR: path.join(process.env.E2E_DATA, "open"), APP_PASSWORD: "" }),
    server(4311, { DATA_DIR: path.join(process.env.E2E_DATA, "locked"), APP_PASSWORD: "hunter2" }),
  ],
});
