"use client";

import { useReadOnly } from "slate-react";
import type { BlockElement, CalloutTone } from "@hello-agent/shared";
import { getCalloutConfig, getNextCalloutTone } from "@/lib/slate/callout";
import { useUpdateBlock } from "./useUpdateBlock";

const TONE_BUTTON_CLASS: Record<CalloutTone, string> = {
  info: "bg-blue-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

export function CalloutToneButton({ element }: { element: BlockElement }) {
  const readOnly = useReadOnly();
  const updateBlock = useUpdateBlock(element);
  const { tone, label, icon } = getCalloutConfig(element.tone);

  return (
    <span contentEditable={false} className="flex h-7 select-none items-center">
      <button
        type="button"
        disabled={readOnly}
        aria-label={`提示框样式：${label}`}
        title={`${label}（点击切换样式）`}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => updateBlock({ tone: getNextCalloutTone(tone) })}
        className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white ${TONE_BUTTON_CLASS[tone]}`}
      >
        {icon}
      </button>
    </span>
  );
}
