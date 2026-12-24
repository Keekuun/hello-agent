import { parseCalloutMarker } from "./callout";

interface MarkdownNode {
  type: string;
  value?: string;
  title?: string | null;
  children?: MarkdownNode[];
  data?: { hName?: string; hProperties?: Record<string, string> };
}

function styledSpan(className: string, children: MarkdownNode[]): MarkdownNode {
  return {
    type: "emphasis",
    data: { hName: "span", hProperties: { className } },
    children,
  };
}

function convertCallout(node: MarkdownNode) {
  const firstText = node.children?.[0]?.children?.[0];
  if (firstText?.type !== "text") return;
  const callout = parseCalloutMarker(firstText.value ?? "");
  if (!callout) return;
  firstText.value = callout.rest;
  node.data = {
    hName: "div",
    hProperties: { className: `callout callout-${callout.tone}` },
  };
}

/** 独占一段、带说明文字的链接显示为卡片：[标题](地址 "说明") */
function convertLinkCard(node: MarkdownNode) {
  const link = node.children?.length === 1 ? node.children[0] : undefined;
  if (link?.type !== "link" || !link.title) return;
  link.children = [
    styledSpan("link-card-title", link.children ?? []),
    styledSpan("link-card-description", [{ type: "text", value: link.title }]),
  ];
  link.title = null;
  link.data = {
    hProperties: {
      className: "link-card",
      target: "_blank",
      rel: "noopener noreferrer",
    },
  };
}

/** 让预览页认识提示框和链接卡片 */
export function remarkContentBlocks() {
  return (tree: MarkdownNode) => {
    const visit = (node: MarkdownNode) => {
      if (node.type === "blockquote") convertCallout(node);
      if (node.type === "paragraph") convertLinkCard(node);
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
