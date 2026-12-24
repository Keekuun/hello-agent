# 02-agent-writing-studio

基于 **Slate + Y.js** 的博客/文章协同编辑器，配套 hello-agent 系列第二章。

## 功能

### 一期
- 块编辑器：标题、段落、列表、引用、代码块、分隔线、图片
- Markdown 快捷键与 `/` 命令菜单
- 分屏预览（GFM + 代码高亮）
- 导出 Markdown / HTML、复制到剪贴板
- Front matter 元数据（slug、状态、标签、封面）
- 自动保存 + 版本快照
- **AI 写作助手**：润色、扩写、插入提纲；通过 tools 直接修改文档块
- Better Auth 邮箱登录

### 二期
- Hocuspocus 实时协同（多标签/多人）
- Awareness 在线头像
- 分享链接（只读 / 可编辑 token）

## 技术栈

| 层级 | 技术 |
|------|------|
| 全栈 | Next.js 16 App Router + React 19 |
| 样式 | Tailwind CSS v4 |
| 编辑器 | Slate + slate-react + @slate-yjs/core + Yjs |
| 协同 | @hocuspocus/server / provider |
| 数据库 | PostgreSQL + Drizzle ORM |
| 认证 | Better Auth |
| AI | Vercel AI SDK |

## 环境要求

- `package.json` → `engines.node`: **>=20.9.0**（Next.js 16）
- 根目录 `.nvmrc`: **22**（供 nvm / fnm 选用，可选）

```bash
node -v   # >= v20.9.0
```

若 `globals.css` 报 `Cannot find @tailwindcss/oxide-win32-x64-msvc`，在项目根执行：

```bash
Remove-Item -Recurse -Force node_modules, apps\web\.next -ErrorAction SilentlyContinue
pnpm install
```

## 快速开始

```bash
cd 02-agent-writing-studio

# 启动 Postgres
docker compose up -d

# 安装依赖
pnpm install

# 配置环境（复制到 apps/web/.env.local）
cp .env.example apps/web/.env.local
# 编辑 .env.local

# 推送数据库 schema
pnpm db:push

# 启动 Web + 协同服务
pnpm dev
```

- 前端：http://localhost:3100（`apps/web` 默认端口 3100）
- 协同 WebSocket：ws://localhost:1234

开启协同时设置：

```env
NEXT_PUBLIC_ENABLE_COLLAB=true
NEXT_PUBLIC_COLLAB_WS_URL=ws://localhost:1234
```

### 协同是怎么确认身份的

1. 打开文档时，网页先向 `/api/documents/<文档 id>/collab-token` 申请一张“通行证”，只有登录后的文档所有者能拿到。
2. 网页带着通行证连接协同服务，协同服务核对签名、有效期（60 秒）和文档是否对得上，不符合就拒绝。
3. 断线重连会自动重新申请，不需要手动操作。

协同服务和网页必须使用同一个密钥。本地开发时两边都读取 `apps/web/.env.local`，不用额外设置；分开部署时，两边都要配置相同的 `COLLAB_TOKEN_SECRET`（不填则使用 `BETTER_AUTH_SECRET`）。

编辑器左上角会显示当前状态：

| 状态 | 含义 |
|------|------|
| 协同已连接 | 可以正常打字，自动保存 |
| 协同连接中… / 协同已断开 | 暂时只读，恢复后自动可编辑 |
| 协同认证失败，请重新登录 | 登录已过期，或没有这篇文档的权限 |
| 本地编辑 | 没有开启协同，单人使用 |

### 目前的限制

- 只有文档所有者能参与协同，“可编辑”的分享链接还不能多人编辑。
- 协同服务只在内存里保存正在编辑的内容，长期保存依靠网页自动写入数据库。

## 目录结构

```
02-agent-writing-studio/
  apps/web/           # Next.js 应用
  packages/shared/    # 共享类型与 Zod schema
  collab-server/      # Hocuspocus 协同服务
  docker-compose.yml
```

## 测试

```bash
pnpm test
```

## 相关

- [01-agent-research-assistant](../01-agent-research-assistant/) — ReAct 研究助手
