import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const studioRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

/** 与网页共用同一份配置，保证两边密钥一致；排在前面的优先，已有的环境变量不会被覆盖 */
export function loadStudioEnv() {
  config({
    path: [
      path.join(studioRoot, "apps/web/.env.local"),
      path.join(studioRoot, "apps/web/.env"),
      path.join(studioRoot, ".env.local"),
      path.join(studioRoot, ".env"),
    ],
    quiet: true,
  });
}
