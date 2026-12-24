/**
 * 协同通行证的签发与校验。
 * 依赖 node:crypto 和服务端密钥，只能在服务端使用，所以不从 index.ts 导出。
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** 通行证只用于建立连接，每次重连都会重新申请，因此有效期可以很短 */
export const COLLAB_TOKEN_TTL_MS = 60_000;

/** 密钥可能与登录共用，加前缀避免两种签名互相冒用 */
const SIGNATURE_PREFIX = "collab-token:v1:";

const collabTokenPayloadSchema = z.object({
  documentId: z.string().min(1),
  userId: z.string().min(1),
  userName: z.string(),
  seedId: z.string().nullable(),
  expiresAt: z.number(),
});

export type CollabTokenPayload = z.infer<typeof collabTokenPayloadSchema>;

export function resolveCollabSecret(
  env: Record<string, string | undefined>,
): string {
  const secret = env.COLLAB_TOKEN_SECRET || env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("缺少 COLLAB_TOKEN_SECRET 或 BETTER_AUTH_SECRET，无法签发协同通行证");
  }
  return secret;
}

function sign(encodedPayload: string, secret: string): Buffer {
  return createHmac("sha256", secret)
    .update(SIGNATURE_PREFIX + encodedPayload)
    .digest();
}

export function createCollabToken(
  claims: Omit<CollabTokenPayload, "expiresAt">,
  secret: string,
  now = Date.now(),
): string {
  const payload: CollabTokenPayload = {
    ...claims,
    expiresAt: now + COLLAB_TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  return `${encodedPayload}.${sign(encodedPayload, secret).toString("base64url")}`;
}

/** 签名错误、格式错误或已过期都返回 null */
export function verifyCollabToken(
  token: string,
  secret: string,
  now = Date.now(),
): CollabTokenPayload | null {
  const [encodedPayload, encodedSignature, ...rest] = token.split(".");
  if (!encodedPayload || !encodedSignature || rest.length > 0) return null;

  const expected = sign(encodedPayload, secret);
  const actual = Buffer.from(encodedSignature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const parsed = collabTokenPayloadSchema.safeParse(
      JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")),
    );
    if (!parsed.success || parsed.data.expiresAt <= now) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
