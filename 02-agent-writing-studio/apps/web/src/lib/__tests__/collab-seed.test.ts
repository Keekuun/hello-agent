import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as Y from "yjs";
import { yTextToSlateElement } from "@slate-yjs/core";
import type { EditorValue } from "@hello-agent/shared";
import { getSeedId, getSharedContent, seedDocIfEmpty } from "../collab/seed";

const VALUE: EditorValue = [
  { id: "b1", type: "heading-one", children: [{ text: "标题" }] },
  {
    id: "b2",
    type: "paragraph",
    children: [{ text: "普通" }, { text: "加粗", bold: true }],
  },
  {
    id: "b3",
    type: "bulleted-list",
    children: [{ id: "b4", type: "list-item", children: [{ text: "列表" }] }],
  },
];

function readContent(doc: Y.Doc) {
  return yTextToSlateElement(getSharedContent(doc)).children;
}

function sync(first: Y.Doc, second: Y.Doc) {
  Y.applyUpdate(second, Y.encodeStateAsUpdate(first));
  Y.applyUpdate(first, Y.encodeStateAsUpdate(second));
}

describe("seedDocIfEmpty", () => {
  it("writes the stored content into an empty document", () => {
    const doc = new Y.Doc();
    seedDocIfEmpty(doc, VALUE);
    assert.deepEqual(readContent(doc), VALUE);
    assert.ok(getSeedId(doc));
  });

  it("keeps existing shared content untouched", () => {
    const doc = new Y.Doc();
    seedDocIfEmpty(doc, VALUE);
    const seedId = getSeedId(doc);
    seedDocIfEmpty(doc, [
      { id: "other", type: "paragraph", children: [{ text: "别的内容" }] },
    ]);
    assert.deepEqual(readContent(doc), VALUE);
    assert.equal(getSeedId(doc), seedId);
  });

  it("does not duplicate content when two tabs seed at the same time", () => {
    const firstTab = new Y.Doc();
    const secondTab = new Y.Doc();
    seedDocIfEmpty(firstTab, VALUE);
    seedDocIfEmpty(secondTab, VALUE);
    sync(firstTab, secondTab);
    assert.deepEqual(readContent(firstTab), VALUE);
    assert.deepEqual(readContent(secondTab), VALUE);
  });

  it("gives different content a different seed id", () => {
    const first = new Y.Doc();
    const second = new Y.Doc();
    seedDocIfEmpty(first, VALUE);
    seedDocIfEmpty(second, VALUE.slice(0, 1));
    assert.notEqual(getSeedId(first), getSeedId(second));
  });
});
