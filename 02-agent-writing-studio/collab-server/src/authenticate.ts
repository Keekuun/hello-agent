import {
  COLLAB_DENIED_REASON,
  COLLAB_META_KEY,
  COLLAB_SEED_ID_KEY,
} from "@hello-agent/shared";
import { verifyCollabToken } from "@hello-agent/shared/collab-token";
import type * as Y from "yjs";

type DeniedReason =
  (typeof COLLAB_DENIED_REASON)[keyof typeof COLLAB_DENIED_REASON];

/** Hocuspocus 会把 error.reason 原样发给浏览器，message 只写进服务端日志 */
export class CollabAuthError extends Error {
  constructor(
    readonly reason: DeniedReason,
    message: string,
  ) {
    super(message);
  }
}

export function authenticateConnection({
  token,
  documentName,
  secret,
  activeDocument,
  now,
}: {
  token: string | null | undefined;
  documentName: string;
  secret: string;
  /** 服务端内存里正在协同的文档，没有人在线时为 undefined */
  activeDocument?: Y.Doc;
  now?: number;
}) {
  const claims = token ? verifyCollabToken(token, secret, now) : null;
  if (!claims) {
    throw new CollabAuthError(
      COLLAB_DENIED_REASON.unauthorized,
      `拒绝连接 ${documentName}：通行证缺失、无效或已过期`,
    );
  }
  if (claims.documentId !== documentName) {
    throw new CollabAuthError(
      COLLAB_DENIED_REASON.unauthorized,
      `拒绝连接 ${documentName}：通行证属于另一篇文档`,
    );
  }

  // 电脑休眠后重连时，房间可能已经由别的设备用新内容重建。
  // 两份来源不同的正文一旦合并会整篇重复，所以让浏览器丢弃旧副本后重新加入。
  const activeSeedId = activeDocument
    ?.getMap(COLLAB_META_KEY)
    .get(COLLAB_SEED_ID_KEY);
  if (claims.seedId && activeSeedId && claims.seedId !== activeSeedId) {
    throw new CollabAuthError(
      COLLAB_DENIED_REASON.staleSession,
      `要求重新加入 ${documentName}：本地副本已过期`,
    );
  }

  return { user: { id: claims.userId, name: claims.userName } };
}
