import type { CalloutTone } from "@hello-agent/shared";

/** marker 使用 GitHub 的提示语法，导出的 markdown 在 GitHub 上也能正常显示 */
export const CALLOUT_TONES: {
  tone: CalloutTone;
  label: string;
  marker: string;
  icon: string;
}[] = [
  { tone: "info", label: "说明", marker: "NOTE", icon: "i" },
  { tone: "success", label: "技巧", marker: "TIP", icon: "✓" },
  { tone: "warning", label: "注意", marker: "WARNING", icon: "!" },
  { tone: "danger", label: "警告", marker: "CAUTION", icon: "×" },
];

export const DEFAULT_CALLOUT_TONE: CalloutTone = "info";

export function getCalloutConfig(tone: CalloutTone | undefined) {
  return CALLOUT_TONES.find((item) => item.tone === tone) ?? CALLOUT_TONES[0];
}

export function getNextCalloutTone(tone: CalloutTone | undefined): CalloutTone {
  const index = CALLOUT_TONES.indexOf(getCalloutConfig(tone));
  return CALLOUT_TONES[(index + 1) % CALLOUT_TONES.length].tone;
}

const MARKER_LINE = new RegExp(
  `^\\[!(${CALLOUT_TONES.map((item) => item.marker).join("|")})\\][ \\t]*(?:\\n|$)`,
);

/** 识别引用内容开头的 [!NOTE] 等标记，返回样式和去掉标记后的文字 */
export function parseCalloutMarker(
  text: string,
): { tone: CalloutTone; rest: string } | null {
  const match = text.match(MARKER_LINE);
  const config = CALLOUT_TONES.find((item) => item.marker === match?.[1]);
  if (!match || !config) return null;
  return { tone: config.tone, rest: text.slice(match[0].length) };
}
