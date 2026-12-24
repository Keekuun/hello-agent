"use client";

import { useReadOnly } from "slate-react";
import type { BlockElement } from "@hello-agent/shared";
import { useUpdateBlock } from "./useUpdateBlock";

export function TodoCheckbox({ element }: { element: BlockElement }) {
  const readOnly = useReadOnly();
  const updateBlock = useUpdateBlock(element);

  return (
    <span contentEditable={false} className="flex h-7 select-none items-center">
      <input
        type="checkbox"
        aria-label="完成待办"
        checked={!!element.checked}
        disabled={readOnly}
        onChange={(event) => updateBlock({ checked: event.target.checked })}
        className="h-4 w-4 cursor-pointer accent-[#3370ff]"
      />
    </span>
  );
}
