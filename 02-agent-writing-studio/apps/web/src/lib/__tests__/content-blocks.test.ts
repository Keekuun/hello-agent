import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createEditor, Editor, Transforms } from "slate";
import { withReact } from "slate-react";
import type { BlockElement, EditorValue } from "@hello-agent/shared";
import { insertBlockAfter, setBlockTypeAt } from "../slate/block-actions";
import { CALLOUT_TONES } from "../slate/callout";
import { slateToHtml, slateToMarkdown } from "../slate/markdown";
import {
  applyMarkdownShortcutOnPaste,
  applyMarkdownShortcutOnSpace,
  markdownTextToBlocks,
} from "../slate/markdown-shortcuts";
import { withBlocks } from "../slate/plugins";
import { toSafeHttpUrl } from "../slate/safe-url";
import {
  addTableColumn,
  addTableRow,
  createTableRows,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  removeTableColumn,
  removeTableRow,
  setTableCell,
} from "../slate/table";

function editorWith(...blocks: Partial<BlockElement>[]) {
  const editor = withBlocks(withReact(createEditor()));
  editor.children = blocks.map((block, index) => ({
    id: `b${index}`,
    type: "paragraph",
    children: [{ text: "" }],
    ...block,
  }));
  Transforms.select(editor, Editor.end(editor, []));
  return editor;
}

function blocksOf(editor: Editor) {
  return editor.children as BlockElement[];
}

const withoutIds = (value: EditorValue) =>
  value.map((block) => ({ ...block, id: "" }));

const CONTENT: EditorValue = [
  { id: "1", type: "todo-item", checked: false, children: [{ text: "买菜" }] },
  { id: "2", type: "todo-item", checked: true, children: [{ text: "做饭" }] },
  ...CALLOUT_TONES.map(({ tone }): BlockElement => ({
    id: tone,
    type: "callout",
    tone,
    children: [{ text: "第一行\n第二行" }],
  })),
  {
    id: "3",
    type: "table",
    rows: [
      ["姓名", "a|b"],
      ["C:\\dir\\", ""],
    ],
    children: [{ text: "" }],
  },
  {
    id: "4",
    type: "link-card",
    url: "https://example.com/a?b=1&c=2",
    title: '标题 [1] \\ "x"',
    description: '说明 "引号" \\ 反斜杠',
    children: [{ text: "" }],
  },
];

describe("content blocks markdown", () => {
  it("round-trips every new block through markdown", () => {
    const markdown = slateToMarkdown(CONTENT);
    const parsed = markdownTextToBlocks(markdown).filter(
      (block) =>
        block.type !== "paragraph" ||
        (block.children as { text: string }[])[0].text !== "",
    );
    assert.deepEqual(withoutIds(parsed), withoutIds(CONTENT));
  });

  it("keeps consecutive todos in one tight list", () => {
    assert.equal(
      slateToMarkdown(CONTENT.slice(0, 2)),
      "- [ ] 买菜\n- [x] 做饭\n",
    );
  });

  it("does not treat ordinary quotes, links and pipes as new blocks", () => {
    const types = markdownTextToBlocks(
      "> 普通引用\n[链接](https://example.com)\n| 只有一行 |",
    ).map((block) => block.type);
    assert.deepEqual(types, ["blockquote", "paragraph", "paragraph"]);
  });

  it("leaves an oversized table as text instead of dropping rows", () => {
    const rows = Array.from({ length: MAX_TABLE_ROWS + 1 }, () => "| x |");
    const blocks = markdownTextToBlocks(["| h |", "| --- |", ...rows].join("\n"));
    assert.equal(blocks.length, rows.length + 2);
    assert.ok(blocks.every((block) => block.type === "paragraph"));
  });
});

describe("content blocks html", () => {
  it("escapes user text and drops unsafe links", () => {
    const attack = '<img src=x onerror="alert(1)">';
    const html = slateToHtml([
      { id: "1", type: "todo-item", children: [{ text: attack, bold: true }] },
      { id: "2", type: "callout", children: [{ text: attack }] },
      { id: "3", type: "table", rows: [[attack]], children: [{ text: "" }] },
      {
        id: "4",
        type: "link-card",
        url: "javascript:alert(1)",
        title: attack,
        description: attack,
        children: [{ text: "" }],
      },
    ]);
    assert.ok(!html.includes("<img"));
    assert.ok(!html.includes("javascript:"));
    assert.ok(html.includes("<strong>&lt;img"));
  });
});

describe("content blocks editing", () => {
  it("creates todos and callouts from shortcuts", () => {
    for (const [prefix, type] of [
      ["[]", "todo-item"],
      ["[ ]", "todo-item"],
      ["!!", "callout"],
    ]) {
      const editor = editorWith({ children: [{ text: prefix }] });
      assert.equal(applyMarkdownShortcutOnSpace(editor), true);
      assert.equal(blocksOf(editor)[0].type, type);
      assert.equal(Editor.string(editor, [0]), "");
    }
  });

  it("continues todos on enter and leaves the list on an empty one", () => {
    const editor = editorWith({
      type: "todo-item",
      checked: true,
      children: [{ text: "a" }],
    });
    editor.insertBreak();
    const [first, second] = blocksOf(editor);
    assert.equal(first.checked, true);
    assert.equal(second.type, "todo-item");
    assert.equal(second.checked, false);
    assert.notEqual(first.id, second.id);

    editor.insertBreak();
    assert.equal(blocksOf(editor).length, 2);
    assert.equal(blocksOf(editor)[1].type, "paragraph");
  });

  it("keeps existing text when converting to a table or link card", () => {
    const table = editorWith({ children: [{ text: "原文" }] });
    setBlockTypeAt(table, [0], "table");
    assert.equal(blocksOf(table)[0].rows?.[0][0], "原文");

    const card = editorWith({ children: [{ text: "原文" }] });
    setBlockTypeAt(card, [0], "link-card");
    assert.equal(blocksOf(card)[0].title, "原文");
  });

  it("inserts new blocks with usable defaults", () => {
    const editor = editorWith({});
    insertBlockAfter(editor, [0], "table");
    assert.deepEqual(blocksOf(editor)[1].rows, createTableRows());
  });

  it("restores a link card from a pasted line without leftover text", () => {
    const editor = editorWith({ children: [{ text: "旧文字" }] });
    applyMarkdownShortcutOnPaste(editor, '[标题](<https://example.com/> "说明")');
    const [card] = blocksOf(editor);
    assert.equal(card.type, "link-card");
    assert.equal(card.url, "https://example.com/");
    assert.deepEqual(card.children, [{ text: "" }]);
  });
});

describe("table operations", () => {
  it("edits a cell without mutating the original rows", () => {
    const rows = createTableRows();
    assert.equal(setTableCell(rows, 1, 2, "x")[1][2], "x");
    assert.equal(rows[1][2], "");
  });

  it("only removes an empty last row or column", () => {
    const rows = createTableRows();
    assert.equal(removeTableRow(rows).length, rows.length - 1);
    assert.equal(removeTableColumn(rows)[0].length, rows[0].length - 1);

    const filled = setTableCell(rows, 2, 2, "x");
    assert.equal(removeTableRow(filled), filled);
    assert.equal(removeTableColumn(filled), filled);
  });

  it("stays within the size limits", () => {
    let rows = createTableRows();
    for (let count = 0; count < MAX_TABLE_ROWS * 2; count++) {
      rows = addTableColumn(addTableRow(rows));
    }
    assert.equal(rows.length, MAX_TABLE_ROWS);
    assert.equal(rows[0].length, MAX_TABLE_COLUMNS);
  });
});

describe("toSafeHttpUrl", () => {
  it("accepts http links and adds a missing scheme", () => {
    assert.equal(toSafeHttpUrl("example.com"), "https://example.com/");
    assert.equal(toSafeHttpUrl("http://a.com/x"), "http://a.com/x");
  });

  it("rejects dangerous and empty values", () => {
    for (const value of [
      undefined,
      "",
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "data:text/html,x",
      "https://",
    ]) {
      assert.equal(toSafeHttpUrl(value), null);
    }
  });
});
