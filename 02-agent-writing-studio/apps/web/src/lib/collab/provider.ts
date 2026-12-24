import * as Y from "yjs";
import {
  HocuspocusProvider,
  HocuspocusProviderWebsocket,
} from "@hocuspocus/provider";
import { COLLAB_DENIED_REASON } from "@hello-agent/shared";
import { getSeedId } from "./seed";
import { fetchCollabToken, TransientTokenError } from "./token";

export type CollabConnectionStatus =
  | "local"
  | "connecting"
  | "synced"
  | "disconnected"
  | "unauthorized";

export interface CollabConnection {
  doc: Y.Doc;
  provider: HocuspocusProvider;
  destroy: () => void;
}

const TOKEN_RETRY_DELAY_MS = 3000;

export function isCollabEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_ENABLE_COLLAB === "true" ||
    process.env.NEXT_PUBLIC_ENABLE_COLLAB === "1"
  );
}

/** 会立即打开 WebSocket，只能在浏览器的 effect 中调用，并在清理时执行 destroy */
export function createCollabConnection(
  documentId: string,
  user: { name: string; color: string },
  handlers: {
    onStatusChange: (status: CollabConnectionStatus) => void;
    /** 首次同步和每次重连后同步完成时都会触发 */
    onSynced: () => void;
    /** 本地副本已过期，需要丢弃并重新建立连接 */
    onStaleSession: () => void;
  },
): CollabConnection {
  const doc = new Y.Doc();
  const wsUrl =
    process.env.NEXT_PUBLIC_COLLAB_WS_URL ?? "ws://localhost:1234";

  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let shouldRetryToken = false;

  const socket = new HocuspocusProviderWebsocket({ url: wsUrl });
  const provider = new HocuspocusProvider({
    websocketProvider: socket,
    name: documentId,
    document: doc,
    // 标签页之间也必须经过协同服务，否则会绕过权限和过期副本检查
    broadcast: false,
    // 每次重连都会重新调用，因此不会用到过期的通行证
    token: async () => {
      shouldRetryToken = false;
      try {
        return await fetchCollabToken(documentId, getSeedId(doc));
      } catch (error) {
        shouldRetryToken = error instanceof TransientTokenError;
        throw error;
      }
    },
    onConnect: () => {
      handlers.onStatusChange("connecting");
    },
    onSynced: ({ state }) => {
      // 断线时也会触发一次，此时 state 为 false
      if (!state) return;
      handlers.onSynced();
      handlers.onStatusChange("synced");
    },
    onDisconnect: () => {
      handlers.onStatusChange("disconnected");
    },
    onAuthenticationFailed: ({ reason }) => {
      if (reason === COLLAB_DENIED_REASON.staleSession) {
        handlers.onStaleSession();
        return;
      }
      console.error("[collab] 认证失败", reason);
      if (shouldRetryToken) {
        handlers.onStatusChange("disconnected");
        retryTimer = setTimeout(() => {
          void provider.connect();
        }, TOKEN_RETRY_DELAY_MS);
        return;
      }
      handlers.onStatusChange("unauthorized");
    },
  });
  provider.setAwarenessField("user", user);

  return {
    doc,
    provider,
    destroy: () => {
      if (retryTimer) clearTimeout(retryTimer);
      provider.destroy();
      socket.destroy();
      doc.destroy();
    },
  };
}

export const AWARENESS_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#ec4899",
];
