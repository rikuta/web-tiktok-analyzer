# TikTok 视频解析助手

输入 TikTok 视频链接，解析视频信息并支持一键下载 MP4。基于 [yt-dlp](https://github.com/yt-dlp/yt-dlp) 与 Next.js 构建。

## 功能

- **解析视频信息**：标题、作者、封面、播放/点赞/评论/分享数
- **获取真实下载地址**：支持复制直链
- **一键下载 MP4**：通过页面链接流式下载，避免直链 403
- **历史记录**：本地保存分析记录，可快速再次分析
- **响应式界面**：适配桌面与移动端

## 技术栈

- [Next.js](https://nextjs.org/) 16 (App Router)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [yt-dlp](https://github.com/yt-dlp/yt-dlp)（解析与下载）

## 环境要求

- **Node.js** 18+
- **yt-dlp**：需在系统或环境中安装（如 `pip install yt-dlp` 或 `brew install yt-dlp`）

## 快速开始

### 1. 克隆并安装依赖

```bash
git clone https://github.com/rikuta/web-tiktok-analyzer.git
cd web-tiktok-analyzer
npm install
```

### 2. 配置环境变量（可选）

复制环境变量示例并按需修改：

```bash
cp .env.example .env.local
```

| 变量 | 说明 |
|------|------|
| `YT_DLP_PATH` | yt-dlp 可执行文件完整路径（若系统 PATH 中无 yt-dlp 时填写） |
| `YT_DLP_PROXY` | 代理地址（若访问 TikTok 需代理时填写，如 `http://127.0.0.1:7890`） |

### 3. 启动开发服务

```bash
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。

### 4. 生产构建

```bash
npm run build
npm start
```

## 部署

本应用依赖 **yt-dlp**，需部署在可安装并执行该工具的环境，不适合纯 Serverless（如仅使用 Vercel 函数）。

### 推荐方式：Docker

项目已包含 `Dockerfile`（内建 Node + yt-dlp），适用于 Railway、Render、Fly.io 或自建服务器：

```bash
docker build -t tiktok-analyzer .
docker run -p 3000:3000 -e YT_DLP_PROXY=http://代理地址 tiktok-analyzer
```

### 其他方式

- **Railway / Render / Fly.io**：连接 GitHub 仓库，选择 Docker 构建即可。
- **VPS（Ubuntu 等）**：安装 Node、Python3、yt-dlp 后执行 `npm ci && npm run build && npm start`，可使用 PM2 守护进程。

### 部署选项摘要

| 方式 | 说明 |
|------|------|
| **Docker** | `docker build -t tiktok-analyzer . && docker run -p 3000:3000 tiktok-analyzer` |
| **Railway / Render / Fly.io** | 关联仓库，选择 Docker 部署 |
| **VPS** | 安装 Node + yt-dlp，执行 `npm run build && npm start` 或使用 PM2 |

## 注意事项

- 请遵守 **TikTok 服务条款** 及您所在地区的法律法规。
- 请勿将本工具用于侵权、批量抓取或商业滥用。
- 部分地区访问 TikTok 需配置代理（`YT_DLP_PROXY`）；部署在海外时建议保持 yt-dlp 更新（`yt-dlp -U`）。

## 开源协议

[MIT](./LICENSE)

---

## 发布到 GitHub 前建议

1. **不要提交**：`.env.local`、`.env.production` 等含本地/敏感配置的文件（已列入 `.gitignore`）。
2. 仓库地址与 `package.json` 的 `repository` 已按当前配置填写，若你的 GitHub 用户名并非 `rikuta`，请替换为你的用户名。
