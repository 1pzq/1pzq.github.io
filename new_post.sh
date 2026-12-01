#!/usr/bin/env bash
# 快速新建博客文章脚本
# 用法: ./new_post.sh "文章标题" [标签1,标签2]

set -e

TITLE="${1:-新文章}"
TAGS_RAW="${2:-笔记}"
TODAY=$(date +%Y-%m-%d)
SLUG=$(echo "$TITLE" | tr ' ' '-')
FILE="_posts/${TODAY}-${SLUG}.md"

if [ -f "$FILE" ]; then
  echo "文件已存在: $FILE"
  exit 1
fi

{
  echo "---"
  echo "title: ${TITLE}"
  echo "subtitle: "
  echo "date: ${TODAY}"
  echo "tags:"
  IFS=',' read -ra TAG_ARR <<< "$TAGS_RAW"
  for tag in "${TAG_ARR[@]}"; do
    CLEAN_TAG=$(echo "$tag" | xargs)
    [ -n "$CLEAN_TAG" ] && echo "  - ${CLEAN_TAG}"
  done
  echo "---"
  echo ""
  echo "## 前言"
  echo ""
  echo "在这里开始写作……"
  echo ""
  echo "## 核心内容"
  echo ""
  echo "## 总结"
  echo ""
} > "$FILE"

echo "已创建新文章: $FILE"
