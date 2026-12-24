import path from "path";
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// loadEnvConfig 会缓存第一次加载的目录，换目录必须传 forceReload，否则第二次调用无效
const FORCE_RELOAD = true;
loadEnvConfig(__dirname);
if (!process.env.DATABASE_URL) {
  loadEnvConfig(
    path.resolve(__dirname, "../.."),
    undefined,
    undefined,
    FORCE_RELOAD,
  );
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
