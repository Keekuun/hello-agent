"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useReadOnly } from "slate-react";

/**
 * 表格、卡片内部的输入框。
 * Slate 的更新是异步的，直接受控会导致光标跳动、中文输入中断，所以聚焦期间以本地草稿为准。
 */
export function BlockTextInput({
  value,
  onValueChange,
  ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const readOnly = useReadOnly();
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      {...inputProps}
      readOnly={readOnly}
      value={draft ?? value}
      onFocus={() => setDraft(value)}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        setDraft(event.target.value);
        onValueChange(event.target.value);
      }}
    />
  );
}
