import { useEffect, useState, type RefObject } from "react";
import { createEditor } from "slate";
import { withReact } from "slate-react";
import { withYjs, YjsEditor } from "@slate-yjs/core";
import type { HocuspocusProvider } from "@hocuspocus/provider";
import type { EditorValue } from "@hello-agent/shared";
import { withBlocks } from "@/lib/slate/plugins";
import type { CustomEditor } from "@/lib/slate/types";
import {
  AWARENESS_COLORS,
  createCollabConnection,
  isCollabEnabled,
  type CollabConnectionStatus,
} from "./provider";
import { getSharedContent, seedDocIfEmpty } from "./seed";

export interface CollabSession {
  /** 每次重新加入房间都会递增，用于让编辑器界面整体重建 */
  id: number;
  editor: CustomEditor;
  provider: HocuspocusProvider;
}

/**
 * 管理协同连接的完整生命周期。
 * 首次同步完成前 session 为 null，此时界面应只读展示数据库里的内容。
 */
export function useCollabEditor({
  documentId,
  userName,
  latestValueRef,
}: {
  documentId: string;
  userName: string;
  /** 房间为空时用来初始化的内容 */
  latestValueRef: RefObject<EditorValue>;
}) {
  const [status, setStatus] = useState<CollabConnectionStatus>(() =>
    isCollabEnabled() ? "connecting" : "local",
  );
  const [session, setSession] = useState<CollabSession | null>(null);
  const [sessionId, setSessionId] = useState(0);

  useEffect(() => {
    if (!isCollabEnabled()) return;

    let editor: CustomEditor | null = null;
    const color =
      AWARENESS_COLORS[Math.floor(Math.random() * AWARENESS_COLORS.length)];

    const connection = createCollabConnection(
      documentId,
      { name: userName, color },
      {
        onStatusChange: setStatus,
        onSynced: () => {
          if (editor) return;
          // connect 会用共享文档覆盖编辑器内容，所以必须先初始化共享文档
          seedDocIfEmpty(connection.doc, latestValueRef.current);
          editor = withYjs(
            withReact(withBlocks(createEditor())),
            getSharedContent(connection.doc),
          ) as CustomEditor;
          YjsEditor.connect(editor);
          setSession({ id: sessionId, editor, provider: connection.provider });
        },
        onStaleSession: () => {
          setStatus("connecting");
          setSessionId((previous) => previous + 1);
        },
      },
    );

    return () => {
      if (editor) YjsEditor.disconnect(editor);
      connection.destroy();
    };
  }, [documentId, userName, latestValueRef, sessionId]);

  return { status, session };
}
