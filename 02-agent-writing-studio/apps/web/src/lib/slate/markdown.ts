import type { BlockElement, CustomText, EditorValue } from "@hello-agent/shared";
import { getCalloutConfig } from "./callout";
import { toSafeHttpUrl } from "./safe-url";
import { createTableRows, tableToMarkdown } from "./table";

function textToMd(node: CustomText): string {
  let t = node.text;
  if (node.code) t = `\`${t}\``;
  if (node.bold && node.italic) t = `***${t}***`;
  else if (node.bold) t = `**${t}**`;
  else if (node.italic) t = `*${t}*`;
  if (node.underline) t = `<u>${t}</u>`;
  return t;
}

function inlineChildren(children: CustomText[] | BlockElement[]): string {
  return children
    .map((c) => ("text" in c ? textToMd(c as CustomText) : ""))
    .join("");
}

function linkCardToMd(block: BlockElement): string {
  const url = toSafeHttpUrl(block.url);
  const title = (block.title || url || "").replace(/[\\[\]]/g, "\\$&");
  if (!url) return `${title}\n`;
  // 说明放在链接的 title 里；没有说明时用网站域名，预览据此识别卡片
  const description = (block.description || new URL(url).hostname).replace(
    /[\\"]/g,
    "\\$&",
  );
  return `[${title}](<${url}> "${description}")\n`;
}

function blockToMd(block: BlockElement, listPrefix = ""): string {
  const inline = inlineChildren(block.children as CustomText[]);

  switch (block.type) {
    case "heading-one":
      return `# ${inline}\n`;
    case "heading-two":
      return `## ${inline}\n`;
    case "heading-three":
      return `### ${inline}\n`;
    case "heading-four":
      return `#### ${inline}\n`;
    case "heading-five":
      return `##### ${inline}\n`;
    case "blockquote":
      return `> ${inline}\n`;
    case "code-block":
      return `\`\`\`${block.language ?? ""}\n${inline}\n\`\`\`\n`;
    case "divider":
      return `---\n`;
    case "image":
      return `![${block.alt ?? ""}](${block.url ?? ""})\n`;
    case "todo-item":
      return `- [${block.checked ? "x" : " "}] ${inline}\n`;
    case "callout":
      return `> [!${getCalloutConfig(block.tone).marker}]\n> ${inline.replace(/\n/g, "\n> ")}\n`;
    case "table":
      return `${tableToMarkdown(block.rows?.length ? block.rows : createTableRows())}\n`;
    case "link-card":
      return linkCardToMd(block);
    case "list-item":
      return `${listPrefix}${inline}\n`;
    case "bulleted-list":
    case "numbered-list": {
      const items = (block.children as BlockElement[]).map((item, i) => {
        const prefix =
          block.type === "numbered-list" ? `${i + 1}. ` : "- ";
        return blockToMd({ ...item, type: "list-item" }, prefix);
      });
      return items.join("");
    }
    default:
      return `${inline}\n\n`;
  }
}

export function slateToMarkdown(value: EditorValue): string {
  return (
    value
      .map((block, index) => {
        // 连续的待办之间不留空行，否则会被拆成松散列表
        const isInsideTodoGroup =
          block.type === "todo-item" && value[index + 1]?.type === "todo-item";
        return blockToMd(block) + (isInsideTodoGroup ? "" : "\n");
      })
      .join("")
      .trim() + "\n"
  );
}

export function buildFrontMatter(meta: {
  title: string;
  slug: string;
  description?: string | null;
  tags?: string[];
  coverUrl?: string | null;
}): string {
  const lines = ["---", `title: "${meta.title.replace(/"/g, '\\"')}"`, `slug: ${meta.slug}`];
  if (meta.description) lines.push(`description: "${meta.description.replace(/"/g, '\\"')}"`);
  if (meta.coverUrl) lines.push(`cover: ${meta.coverUrl}`);
  if (meta.tags?.length) lines.push(`tags: [${meta.tags.map((t) => `"${t}"`).join(", ")}]`);
  lines.push("---", "");
  return lines.join("\n");
}

export function exportMarkdown(
  value: EditorValue,
  meta: Parameters<typeof buildFrontMatter>[0],
): string {
  return buildFrontMatter(meta) + slateToMarkdown(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineToHtml(children: CustomText[]): string {
  return children
    .map((node) => {
      let html = escapeHtml(node.text).replace(/\n/g, "<br />");
      if (node.code) html = `<code>${html}</code>`;
      if (node.bold) html = `<strong>${html}</strong>`;
      if (node.italic) html = `<em>${html}</em>`;
      if (node.underline) html = `<u>${html}</u>`;
      return html;
    })
    .join("");
}

function tableToHtml(rows: string[][]): string {
  const [header, ...body] = rows;
  const toRow = (cells: string[], tag: "th" | "td") =>
    `<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join("")}</tr>`;
  return `<table border="1"><thead>${toRow(header, "th")}</thead><tbody>${body
    .map((row) => toRow(row, "td"))
    .join("")}</tbody></table>`;
}

function linkCardToHtml(block: BlockElement): string {
  const url = toSafeHttpUrl(block.url);
  const title = escapeHtml(block.title || url || "");
  const description = block.description
    ? `<br />${escapeHtml(block.description)}`
    : "";
  return url
    ? `<p><a href="${escapeHtml(url)}">${title}</a>${description}</p>`
    : `<p>${title}${description}</p>`;
}

export function slateToHtml(value: EditorValue): string {
  const body = value
    .map((block) => {
      const inline = inlineChildren(block.children as CustomText[]);
      switch (block.type) {
        case "heading-one":
          return `<h1>${inline}</h1>`;
        case "heading-two":
          return `<h2>${inline}</h2>`;
        case "heading-three":
          return `<h3>${inline}</h3>`;
        case "heading-four":
          return `<h4>${inline}</h4>`;
        case "heading-five":
          return `<h5>${inline}</h5>`;
        case "blockquote":
          return `<blockquote>${inline}</blockquote>`;
        case "code-block":
          return `<pre><code class="language-${block.language ?? "text"}">${inline}</code></pre>`;
        case "divider":
          return "<hr />";
        case "image":
          return `<img src="${block.url ?? ""}" alt="${block.alt ?? ""}" />`;
        case "todo-item":
          return `<p><input type="checkbox" disabled${block.checked ? " checked" : ""} /> ${inlineToHtml(block.children as CustomText[])}</p>`;
        case "callout":
          return `<blockquote><strong>${getCalloutConfig(block.tone).label}：</strong>${inlineToHtml(block.children as CustomText[])}</blockquote>`;
        case "table":
          return tableToHtml(block.rows?.length ? block.rows : createTableRows());
        case "link-card":
          return linkCardToHtml(block);
        default:
          return `<p>${inline}</p>`;
      }
    })
    .join("\n");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${metaTitle(value)}</title></head><body>${body}</body></html>`;
}

function metaTitle(value: EditorValue): string {
  const h1 = value.find((b) => b.type === "heading-one");
  if (!h1) return "Document";
  return inlineChildren(h1.children as CustomText[]) || "Document";
}
