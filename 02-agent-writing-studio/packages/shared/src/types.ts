export type DocumentStatus = "draft" | "published" | "archived";

export type BlockType =
  | "paragraph"
  | "heading-one"
  | "heading-two"
  | "heading-three"
  | "heading-four"
  | "heading-five"
  | "bulleted-list"
  | "numbered-list"
  | "list-item"
  | "blockquote"
  | "code-block"
  | "divider"
  | "image"
  | "todo-item"
  | "callout"
  | "table"
  | "link-card";

export type CalloutTone = "info" | "success" | "warning" | "danger";

export interface CustomText {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  underline?: boolean;
}

export interface BlockElement {
  id: string;
  type: BlockType;
  children: CustomText[] | BlockElement[];
  language?: string;
  url?: string;
  alt?: string;
  /** 待办事项是否完成 */
  checked?: boolean;
  /** 提示框样式 */
  tone?: CalloutTone;
  /** 表格内容，第一行是表头 */
  rows?: string[][];
  /** 链接卡片的标题和说明 */
  title?: string;
  description?: string;
}

export type EditorValue = BlockElement[];

export interface DocumentMeta {
  id: string;
  title: string;
  slug: string;
  status: DocumentStatus;
  description: string | null;
  coverUrl: string | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentOutlineNode {
  id: string;
  type: BlockType;
  text: string;
  level: number;
  children?: DocumentOutlineNode[];
}

export interface AiDocumentPatch {
  kind: "insert" | "replace" | "delete" | "set_title";
  blockIds?: string[];
  afterBlockId?: string;
  blocks?: BlockElement[];
  title?: string;
}
