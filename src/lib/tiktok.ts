import { spawnSync } from "child_process";

export type TikTokVideoStats = {
  playCount?: number;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
};

export type TikTokVideoMeta = {
  id: string;
  title: string;
  authorName: string;
  coverUrl: string;
  duration?: number;
  stats?: TikTokVideoStats;
  downloadUrl: string;
};

/** 可通过环境变量 YT_DLP_PATH 指定 yt-dlp 完整路径（若终端 PATH 里没有） */
const YT_DLP_CMD = process.env.YT_DLP_PATH || "yt-dlp";
const TIMEOUT_MS = 60_000;

/** 可选：设置 YT_DLP_PROXY 或 HTTP_PROXY 可走代理，避免被 TikTok 限制 IP */
function getProxyArgs(): string[] {
  const proxy =
    process.env.YT_DLP_PROXY ||
    process.env.HTTP_PROXY ||
    process.env.https_proxy;
  if (proxy) return ["--proxy", proxy];
  return [];
}

/**
 * 使用 yt-dlp 解析 TikTok 视频信息并获取真实下载地址。
 * 依赖：系统已安装 yt-dlp（如 pip install yt-dlp 或 brew install yt-dlp）。
 * 若遇 IP 被限制，可设置环境变量 YT_DLP_PROXY 或 HTTP_PROXY 后重试。
 */
export async function fetchTikTokMeta(url: string): Promise<TikTokVideoMeta> {
  const proxyArgs = getProxyArgs();

  // 1. 获取元数据 JSON
  const metaResult = spawnSync(
    YT_DLP_CMD,
    ["--dump-json", "--no-playlist", "--no-warnings", ...proxyArgs, url],
    { encoding: "utf-8", timeout: TIMEOUT_MS, maxBuffer: 2 * 1024 * 1024 }
  );

  if (metaResult.status !== 0) {
    const stderr = metaResult.stderr?.trim() || metaResult.error?.message || "";
    throw new Error(
      stderr || "yt-dlp 获取视频信息失败，请检查链接是否有效。"
    );
  }

  let meta: Record<string, unknown>;
  try {
    meta = JSON.parse(metaResult.stdout) as Record<string, unknown>;
  } catch {
    throw new Error("解析 yt-dlp 输出失败。");
  }

  // 2. 获取最佳 MP4 直链（用于下载）
  const urlResult = spawnSync(
    YT_DLP_CMD,
    ["-f", "best[ext=mp4]/best", "--get-url", "--no-playlist", "--no-warnings", ...proxyArgs, url],
    { encoding: "utf-8", timeout: TIMEOUT_MS, maxBuffer: 8192 }
  );

  let downloadUrl: string;
  if (urlResult.status === 0 && urlResult.stdout?.trim()) {
    downloadUrl = urlResult.stdout.trim();
  } else {
    // 若无单独 URL，尝试从 meta.formats 取
    const formats = meta.formats as Array<{ url?: string; ext?: string }> | undefined;
    const best =
      formats?.find((f) => f.url && (f.ext === "mp4" || !f.ext)) ?? formats?.[0];
    if (best?.url) {
      downloadUrl = best.url;
    } else {
      throw new Error("无法获取视频下载地址。");
    }
  }

  const id = (meta.id as string) ?? "unknown";
  const title = (meta.title as string) || (meta.fulltitle as string) || id;
  const authorName =
    (meta.uploader as string) ||
    (meta.creator as string) ||
    (meta.channel as string) ||
    "未知作者";
  const coverUrl =
    (meta.thumbnail as string) ||
    (meta.thumbnails as Array<{ url?: string }>)?.[0]?.url ||
    "";
  const duration = typeof meta.duration === "number" ? meta.duration : undefined;

  const stats: TikTokVideoStats = {};
  if (typeof meta.view_count === "number") stats.playCount = meta.view_count;
  if (typeof meta.like_count === "number") stats.likeCount = meta.like_count;
  if (typeof meta.comment_count === "number")
    stats.commentCount = meta.comment_count;
  if (typeof meta.repost_count === "number") stats.shareCount = meta.repost_count;

  return {
    id,
    title,
    authorName,
    coverUrl,
    duration,
    stats: Object.keys(stats).length > 0 ? stats : undefined,
    downloadUrl,
  };
}
