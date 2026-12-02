#!/usr/bin/env bash
# ==========================================================================
# publish.command — pzqy 博客一键发布脚本（macOS 可直接在访达双击运行）
# 功能：自动检查修复 Markdown 代码块空行 -> 自动提交 -> 一键推送到 GitHub
# ==========================================================================

set -e

# 切换到脚本所在的博客根目录
cd "$(dirname "$0")"

echo "=========================================="
echo "  ✨ pzqy 博客一键发布助手"
echo "=========================================="
echo ""

# 1. 自动规范 _posts/*.md 的代码块/标题/引用块空行，避免 Jekyll 解析错乱
if command -v python3 >/dev/null 2>&1; then
  echo "🔍 正在检查文章 Markdown 格式..."
  python3 - <<'PY'
import glob, re

def fix_md(text):
    lines = text.splitlines()
    out, idx = [], 0
    if lines and lines[0].strip() == "---":
        out.append(lines[0]); idx = 1
        while idx < len(lines):
            out.append(lines[idx])
            if lines[idx].strip() == "---":
                idx += 1; break
            idx += 1

    in_code = False
    while idx < len(lines):
        line = lines[idx]
        s = line.strip()
        if s.startswith("```"):
            if not in_code:
                if out and out[-1].strip() != "": out.append("")
                out.append(line); in_code = True
            else:
                out.append(line); in_code = False
                if idx + 1 < len(lines) and lines[idx + 1].strip() != "": out.append("")
            idx += 1; continue
        if in_code:
            out.append(line); idx += 1; continue
        if re.match(r'^(\*{3,}|-{3,}|_{3,})$', s):
            if out and out[-1].strip() != "": out.append("")
            out.append("---")
            if idx + 1 < len(lines) and lines[idx + 1].strip() != "": out.append("")
            idx += 1; continue
        if re.match(r'^#{1,6}\s+', s):
            if out and out[-1].strip() != "": out.append("")
            out.append(line)
            if idx + 1 < len(lines) and lines[idx + 1].strip() != "": out.append("")
            idx += 1; continue
        if out and out[-1].lstrip().startswith(">") and s != "" and not line.lstrip().startswith(">"):
            out.append("")
        out.append(line); idx += 1

    cleaned, blanks = [], 0
    for l in out:
        if l.strip() == "":
            blanks += 1
            if blanks <= 1: cleaned.append("")
        else:
            blanks = 0; cleaned.append(l)
    return "\n".join(cleaned).rstrip() + "\n"

fixed = 0
for p in sorted(glob.glob("_posts/*.md")):
    old = open(p, encoding="utf-8").read()
    new = fix_md(old)
    if new != old:
        open(p, "w", encoding="utf-8").write(new)
        fixed += 1
if fixed:
    print(f"   ✅ 已自动优化 {fixed} 篇文章的空行排版")
else:
    print("   ✅ 文章格式检查通过")
PY
fi

# 2. 检查是否有改动
if [ -z "$(git status --porcelain)" ]; then
  echo ""
  echo "📭 当前没有任何新改动，无需上传。"
  echo ""
  read -r -p "按回车键退出..."
  exit 0
fi

echo ""
echo "📝 检测到以下文件变动："
git status -s
echo ""

# 3. 输入提交说明（直接回车自动生成）
DEFAULT_MSG="Update blog ($(date '+%Y-%m-%d %H:%M'))"
read -r -p "✏️  请输入本次更新说明（直接回车使用默认「${DEFAULT_MSG}」）: " USER_MSG
COMMIT_MSG="${USER_MSG:-$DEFAULT_MSG}"

# 4. 提交并推送到 GitHub
echo ""
echo "🚀 正在提交并推送到 GitHub..."
git add -A
git commit -m "$COMMIT_MSG"
git push origin master

echo ""
echo "=========================================="
echo "  🎉 发布成功！"
echo "  等待约 1 分钟后即可访问："
echo "  👉 https://1pzq.github.io"
echo "=========================================="
echo ""
read -r -p "按回车键关闭窗口..."
