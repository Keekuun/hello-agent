import * as Y from "yjs";
import { slateNodesToInsertDelta } from "@slate-yjs/core";
import {
  COLLAB_META_KEY,
  COLLAB_SEED_ID_KEY,
  type EditorValue,
} from "@hello-agent/shared";

const CONTENT_KEY = "content";

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** FNV-1a：把内容映射成 32 位无符号整数，相同内容必得相同结果（非加密用途） */
function hashContent(text: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), FNV_PRIME);
  }
  return hash >>> 0;
}

export function getSharedContent(doc: Y.Doc): Y.XmlText {
  return doc.get(CONTENT_KEY, Y.XmlText) as Y.XmlText;
}

export function getSeedId(doc: Y.Doc): string | null {
  const seedId = doc.getMap(COLLAB_META_KEY).get(COLLAB_SEED_ID_KEY);
  return typeof seedId === "string" ? seedId : null;
}

/**
 * 协同房间为空时，用数据库里的内容初始化。
 * 两个标签页可能同时初始化，所以 clientID 由内容推导：
 * 相同内容生成完全相同的更新，Yjs 合并时会去重，正文不会重复。
 */
export function seedDocIfEmpty(doc: Y.Doc, value: EditorValue): void {
  if (getSharedContent(doc).length > 0) return;

  const seedDoc = new Y.Doc();
  seedDoc.clientID = hashContent(JSON.stringify(value));
  seedDoc.transact(() => {
    getSharedContent(seedDoc).applyDelta(slateNodesToInsertDelta(value), {
      sanitize: false,
    });
    seedDoc
      .getMap(COLLAB_META_KEY)
      .set(COLLAB_SEED_ID_KEY, String(seedDoc.clientID));
  });
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(seedDoc));
  seedDoc.destroy();
}
