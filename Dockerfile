# 构建 + 运行环境：Node + yt-dlp（解析与下载依赖）
FROM node:20-bookworm-slim AS base

# 安装 Python3 与 yt-dlp
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    curl \
    && pip3 install --break-system-packages -U yt-dlp \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 依赖
COPY package.json package-lock.json* ./
RUN npm ci

# 源码与构建
COPY . .
RUN npm run build

EXPOSE 3000
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0

CMD ["npm", "start"]
