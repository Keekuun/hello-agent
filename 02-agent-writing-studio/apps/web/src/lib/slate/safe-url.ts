const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

/** 只接受 http/https 链接，挡住 javascript: 等危险地址；省略协议时按 https 处理 */
export function toSafeHttpUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(
      SCHEME_PATTERN.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}
