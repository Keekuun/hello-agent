import { NextResponse } from "next/server";
import { z } from "zod";
import { collabTokenRequestSchema } from "@hello-agent/shared";
import {
  createCollabToken,
  resolveCollabSecret,
} from "@hello-agent/shared/collab-token";
import { getDocument } from "@/lib/documents";
import { getSession } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

/** 为已登录的文档所有者签发一张短期通行证，供浏览器连接协同服务 */
export async function POST(request: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const { id } = await params;
    const isValidId = z.string().uuid().safeParse(id).success;
    const doc = isValidId ? await getDocument(session.user.id, id) : null;
    if (!doc) {
      return NextResponse.json({ error: "文档不存在" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = collabTokenRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const token = createCollabToken(
      {
        documentId: doc.id,
        userId: session.user.id,
        userName: session.user.name,
        seedId: parsed.data.seedId,
      },
      resolveCollabSecret(process.env),
    );
    return NextResponse.json({ token });
  } catch (e) {
    console.error("[collab-token] 签发失败", e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
