"use client";

import type { BlockElement } from "@hello-agent/shared";
import { toSafeHttpUrl } from "@/lib/slate/safe-url";
import { BlockTextInput } from "./BlockTextInput";
import { useUpdateBlock } from "./useUpdateBlock";

export function LinkCardBlock({ element }: { element: BlockElement }) {
  const updateBlock = useUpdateBlock(element);
  const url = element.url ?? "";
  const safeUrl = toSafeHttpUrl(url);

  return (
    <div
      contentEditable={false}
      className="relative rounded-lg border border-zinc-200 bg-white px-4 py-3"
    >
      <BlockTextInput
        value={element.title ?? ""}
        aria-label="链接标题"
        placeholder="链接标题"
        onValueChange={(title) => updateBlock({ title })}
        className="w-full bg-transparent font-semibold text-zinc-900 outline-none placeholder:text-zinc-300"
      />
      <BlockTextInput
        value={element.description ?? ""}
        aria-label="链接说明"
        placeholder="一句话说明（可选）"
        onValueChange={(description) => updateBlock({ description })}
        className="w-full bg-transparent text-sm text-zinc-500 outline-none placeholder:text-zinc-300"
      />
      <div className="mt-1 flex items-center gap-3 border-t border-zinc-100 pt-1">
        <BlockTextInput
          value={url}
          aria-label="链接地址"
          placeholder="https://example.com"
          onValueChange={(nextUrl) => updateBlock({ url: nextUrl })}
          className="min-w-0 flex-1 bg-transparent text-xs text-blue-600 outline-none placeholder:text-zinc-300"
        />
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs text-zinc-500 hover:text-blue-600"
          >
            打开
          </a>
        )}
        {url && !safeUrl && (
          <span className="shrink-0 text-xs text-red-500">
            地址无效，请以 https:// 开头
          </span>
        )}
      </div>
    </div>
  );
}
