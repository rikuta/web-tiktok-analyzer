import { NextResponse } from "next/server";
import { fetchTikTokMeta } from "@/lib/tiktok";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";

    if (!url) {
      return NextResponse.json(
        { success: false, error: "缺少 url 参数" },
        { status: 400 },
      );
    }

    if (!url.includes("tiktok.com")) {
      return NextResponse.json(
        { success: false, error: "请提供合法的 TikTok 视频链接" },
        { status: 400 },
      );
    }

    const data = await fetchTikTokMeta(url);
    const dataWithPageUrl = { ...data, pageUrl: url };

    return NextResponse.json({ success: true, data: dataWithPageUrl });
  } catch (error) {
    console.error("Analyze API error", error);
    const message =
      error instanceof Error ? error.message : "服务器解析失败，请稍后重试。";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}

