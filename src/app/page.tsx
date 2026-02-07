"use client";

import { FormEvent, useState, useEffect, useCallback } from "react";

const HISTORY_KEY = "tiktok-analyzer-history";
const HISTORY_MAX = 50;

type HistoryItem = {
  pageUrl: string;
  title: string;
  authorName: string;
  coverUrl: string;
  analyzedAt: string;
};

type AnalyzeResponse = {
  success: boolean;
  error?: string;
  data?: {
    id: string;
    title: string;
    authorName: string;
    coverUrl: string;
    duration?: number;
    stats?: {
      playCount?: number;
      likeCount?: number;
      commentCount?: number;
      shareCount?: number;
    };
    downloadUrl: string;
    pageUrl?: string;
  };
};

function formatCount(n: number): string {
  if (n >= 1_0000_0000) return (n / 1_0000_0000).toFixed(1) + "亿";
  if (n >= 1_0000) return (n / 1_0000).toFixed(1) + "万";
  return n.toLocaleString();
}

function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as HistoryItem[];
    return Array.isArray(list) ? list.slice(0, HISTORY_MAX) : [];
  } catch {
    return [];
  }
}

function saveHistory(list: HistoryItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX)));
  } catch {
    // ignore
  }
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse["data"] | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const refreshHistory = useCallback(() => setHistory(loadHistory()), []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  function addToHistory(data: AnalyzeResponse["data"] & { pageUrl: string }) {
    const item: HistoryItem = {
      pageUrl: data.pageUrl,
      title: data.title,
      authorName: data.authorName,
      coverUrl: data.coverUrl ?? "",
      analyzedAt: new Date().toISOString(),
    };
    setHistory((prev) => {
      const next = [item, ...prev.filter((h) => h.pageUrl !== item.pageUrl)];
      saveHistory(next);
      return next;
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setError("请输入 TikTok 视频链接");
      return;
    }
    if (!trimmed.includes("tiktok.com")) {
      setError("看起来这不是一个 TikTok 链接，请检查后重试。");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });

      let json: AnalyzeResponse;
      try {
        json = (await res.json()) as AnalyzeResponse;
      } catch {
        json = { success: false };
      }

      if (!res.ok) {
        setError(json.error ?? `请求失败（${res.status}），请稍后重试。`);
        return;
      }

      if (!json.success || !json.data) {
        setError(json.error ?? "解析失败，请稍后重试。");
        return;
      }

      const data = json.data;
      setResult(data);
      if (data.pageUrl) addToHistory({ ...data, pageUrl: data.pageUrl });
    } catch (err) {
      console.error(err);
      setError(
        "无法连接服务器，请确认已在本机运行 npm run dev；若已运行仍报错，请检查网络或稍后重试。"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!result?.downloadUrl) return;
    void navigator.clipboard.writeText(result.downloadUrl);
  }

  function startNewAnalysis() {
    setResult(null);
    setError(null);
    setUrl("");
    const input = document.getElementById("tiktok-url") as HTMLInputElement | null;
    input?.focus();
  }

  function pickHistory(item: HistoryItem) {
    setUrl(item.pageUrl);
    setResult(null);
    setError(null);
    document.getElementById("tiktok-url")?.focus();
  }

  function clearHistory() {
    setHistory([]);
    saveHistory([]);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-100 to-zinc-200 px-4 py-8 dark:from-zinc-950 dark:to-zinc-900">
      <main className="mx-auto w-full max-w-2xl">
        {/* 标题区 */}
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            TikTok 视频解析助手
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            粘贴链接即可解析视频信息并下载 MP4
          </p>
        </header>

        {/* 输入卡片 */}
        <section className="rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-lg shadow-zinc-200/50 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:shadow-zinc-950/50">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="tiktok-url"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                视频链接
              </label>
              <input
                id="tiktok-url"
                type="url"
                placeholder="https://www.tiktok.com/@用户/video/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400 dark:focus:bg-zinc-800"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "分析中…" : "分析"}
            </button>
          </form>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/50 dark:text-red-400">
              {error}
            </p>
          )}
        </section>

        {/* 结果区：含「分析新视频」按钮 */}
        {result && (
          <section className="mt-6 rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-lg shadow-zinc-200/50 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:shadow-zinc-950/50">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
                解析结果
              </h2>
              <button
                type="button"
                onClick={startNewAnalysis}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                分析新视频
              </button>
            </div>

            <div className="space-y-4">
              {result.coverUrl && (
                <img
                  src={result.coverUrl}
                  alt=""
                  className="h-auto w-full max-w-sm rounded-xl object-cover shadow-md"
                />
              )}
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">
                  {result.title}
                </p>
                <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                  作者：{result.authorName}
                </p>
              </div>

              {result.stats && (
                <dl className="grid grid-cols-2 gap-4 rounded-xl bg-zinc-50/80 p-4 dark:bg-zinc-800/50 sm:grid-cols-4">
                  {typeof result.stats.playCount === "number" && (
                    <div>
                      <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                        播放
                      </dt>
                      <dd className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {formatCount(result.stats.playCount)}
                      </dd>
                    </div>
                  )}
                  {typeof result.stats.likeCount === "number" && (
                    <div>
                      <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                        点赞
                      </dt>
                      <dd className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {formatCount(result.stats.likeCount)}
                      </dd>
                    </div>
                  )}
                  {typeof result.stats.commentCount === "number" && (
                    <div>
                      <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                        评论
                      </dt>
                      <dd className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {formatCount(result.stats.commentCount)}
                      </dd>
                    </div>
                  )}
                  {typeof result.stats.shareCount === "number" && (
                    <div>
                      <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                        分享
                      </dt>
                      <dd className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {formatCount(result.stats.shareCount)}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  下载
                </h3>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    readOnly
                    value={result.downloadUrl}
                    className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      复制链接
                    </button>
                    <a
                      href={`/api/download?url=${encodeURIComponent(
                        result.pageUrl ?? result.downloadUrl
                      )}`}
                      className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-500"
                    >
                      下载视频（MP4）
                    </a>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-500">
                  请遵守 TikTok 使用条款与当地法律，勿用于侵权或批量抓取。
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 历史记录 */}
        <section className="mt-8 rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-lg shadow-zinc-200/50 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:shadow-zinc-950/50">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
              历史记录
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-400"
              >
                清空
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
              暂无记录，分析过的视频会出现在这里
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item) => (
                <li key={item.pageUrl + item.analyzedAt}>
                  <button
                    type="button"
                    onClick={() => pickHistory(item)}
                    className="flex w-full items-center gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-zinc-700/80 dark:bg-zinc-800/50 dark:hover:border-emerald-600/50 dark:hover:bg-emerald-950/30"
                  >
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-lg bg-zinc-200 dark:bg-zinc-700" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                        {item.title || "未命名"}
                      </p>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {item.authorName} ·{" "}
                        {new Date(item.analyzedAt).toLocaleDateString("zh-CN", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
