import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { Readable } from "stream";

const YT_DLP_CMD = process.env.YT_DLP_PATH || "yt-dlp";
const TIMEOUT_MS = 120_000;

function getProxyArgs(): string[] {
  const proxy =
    process.env.YT_DLP_PROXY ||
    process.env.HTTP_PROXY ||
    process.env.https_proxy;
  if (proxy) return ["--proxy", proxy];
  return [];
}

/** 仅接受 TikTok 视频页面链接（用于 yt-dlp 流式下载，避免直链 403） */
function isTikTokPageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      (u.hostname === "www.tiktok.com" || u.hostname.endsWith(".tiktok.com")) &&
      u.pathname.includes("/video/")
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url");

    if (!url) {
      return NextResponse.json(
        { success: false, error: "缺少 url 参数" },
        { status: 400 },
      );
    }

    if (!isTikTokPageUrl(url)) {
      return NextResponse.json(
        {
          success: false,
          error: "请使用 TikTok 视频页面链接下载（例如 https://www.tiktok.com/@用户/video/xxx）",
        },
        { status: 400 },
      );
    }

    const proxyArgs = getProxyArgs();
    const proc = spawn(
      YT_DLP_CMD,
      [
        "-f",
        "best[ext=mp4]/best",
        "--no-playlist",
        "--no-warnings",
        "-o",
        "-",
        ...proxyArgs,
        url,
      ],
      { env: process.env, stdio: ["ignore", "pipe", "pipe"] },
    );

    let resolved = false;

    const responsePromise = new Promise<Response>((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          proc.kill("SIGKILL");
          reject(new Error("下载超时"));
        }
      }, TIMEOUT_MS);

      proc.stdout.once("data", (firstChunk: Buffer) => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timeout);
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(firstChunk);
            proc.stdout.on("data", (chunk: Buffer) => controller.enqueue(chunk));
            proc.stdout.on("end", () => controller.close());
            proc.stdout.on("error", (e) => controller.error(e));
          },
        });
        resolve(
          new Response(stream, {
            headers: {
              "Content-Type": "video/mp4",
              "Content-Disposition": 'attachment; filename="tiktok-video.mp4"',
              "Cache-Control": "no-store",
            },
          }),
        );
      });

      proc.on("close", (code) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          if (code !== 0) {
            reject(new Error(`yt-dlp 退出码 ${code}，请确认链接有效且可访问`));
          }
        }
      });
      proc.on("error", (err) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          reject(err);
        }
      });

      proc.stderr?.on("data", (data) => {
        console.error("yt-dlp stderr:", data.toString());
      });
    });

    return await responsePromise;
  } catch (error) {
    console.error("Download API error", error);
    const message =
      error instanceof Error ? error.message : "服务器下载失败，请稍后重试。";
    return NextResponse.json(
      { success: false, error: message },
      { status: 502 },
    );
  }
}
