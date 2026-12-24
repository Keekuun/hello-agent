import type { BlockElement, BlockType } from "@hello-agent/shared";
import { DEFAULT_CALLOUT_TONE } from "./callout";
import { createTableRows } from "./table";

/** 各类型块的初始属性。text 是转换前的文字，避免转成表格或卡片后看不到原内容 */
export function getBlockDefaults(
  type: BlockType,
  text = "",
): Partial<BlockElement> {
  switch (type) {
    case "image":
      return { url: "", alt: "" };
    case "code-block":
      return { language: "typescript" };
    case "todo-item":
      return { checked: false };
    case "callout":
      return { tone: DEFAULT_CALLOUT_TONE };
    case "table":
      return { rows: createTableRows(text) };
    case "link-card":
      return { url: "", title: text, description: "" };
    default:
      return {};
  }
}
