import { defineConfig } from "drizzle-kit";

export default defineConfig({ dialect: "sqlite", casing: "snake_case", schema: "./src/lib/schema.ts", out: "./drizzle" });
