# pzqy · Digital Garden

基于 Jekyll 与 GitHub Pages 构建的个人轻盈画廊风 Bento 博客。

## 目录结构

- `_config.yml` — 站点配置（品牌名、链接、默认文章配置）
- `_layouts/bento.html` — 全站统一轻盈画廊风框架
- `_layouts/post.html` — 文章阅读页（进度条、自动目录、代码复制、图片灯箱）
- `index.html` / `about.html` / `tags.html` — 首页、关于页、标签归档页
- `css/bento.css` & `js/bento.js` — 全站样式与交互动效（零 jQuery / Bootstrap 依赖）
- `_posts/` — 博客文章目录

## 如何写新文章

### 方式一：命令行一键创建（推荐）

```bash
./new_post.sh "我的新文章标题" "Web3,DeFi"
```

脚本会自动在 `_posts/` 下生成带今天日期与最简格式的 Markdown 文件。

### 方式二：手动新建

在 `_posts/` 下新建 `YYYY-MM-DD-文章名.md`，头部只需写 4 行（`layout` 与 `author` 已在 `_config.yml` 中自动默认填充）：

```yaml
---
title: 文章标题
subtitle: 一句话副标题（可选）
date: 2026-12-01
tags:
  - Web3
  - 笔记
---
```

完整排版示例可参考 [NEW_POST_TEMPLATE.md](./NEW_POST_TEMPLATE.md)。

## 发布上线

```bash
git add .
git commit -m "Add new post"
git push origin master
```
