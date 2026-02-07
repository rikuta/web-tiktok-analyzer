# 更新日志

本文档记录项目的版本变更。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

## [0.1.0] - 2025-02-07

### 新增

- 输入 TikTok 视频链接解析视频信息（标题、作者、封面、播放/点赞/评论/分享）
- 基于 yt-dlp 获取真实下载地址并支持复制
- 一键下载 MP4（通过页面链接流式下载，避免直链 403）
- 历史记录（本地 localStorage，支持清空与快速再次分析）
- 结果页「分析新视频」按钮
- 响应式界面与基础暗色模式
- Dockerfile 与部署说明（Railway / Render / Fly.io / VPS）

### 技术

- Next.js 16 (App Router) + Tailwind CSS 4
- 服务端调用 yt-dlp 进行解析与流式下载
- 可选环境变量：`YT_DLP_PATH`、`YT_DLP_PROXY`
