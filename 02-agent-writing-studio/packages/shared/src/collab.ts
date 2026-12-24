import { z } from "zod";

/** Y.Doc 里存放协同元信息（非正文）的 Map 名称 */
export const COLLAB_META_KEY = "meta";

/** 元信息中记录“正文是由哪份初始内容生成的”，用来识别过期的本地副本 */
export const COLLAB_SEED_ID_KEY = "seedId";

/** 协同服务拒绝连接时返回给浏览器的原因 */
export const COLLAB_DENIED_REASON = {
  unauthorized: "unauthorized",
  staleSession: "stale-session",
} as const;

export const collabTokenRequestSchema = z.object({
  seedId: z.string().max(64).nullable().default(null),
});
