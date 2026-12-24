/** 网络抖动或服务器临时出错，稍后重试即可恢复；未登录、没有权限则不属于此类 */
export class TransientTokenError extends Error {}

const HTTP_SERVER_ERROR = 500;

export async function fetchCollabToken(
  documentId: string,
  seedId: string | null,
): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`/api/documents/${documentId}/collab-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seedId }),
    });
  } catch (error) {
    throw new TransientTokenError(`网络错误：${error}`);
  }

  if (response.status >= HTTP_SERVER_ERROR) {
    throw new TransientTokenError(`服务器错误：${response.status}`);
  }
  if (!response.ok) {
    throw new Error(`申请协同通行证被拒绝：${response.status}`);
  }
  const { token } = (await response.json()) as { token: string };
  return token;
}
