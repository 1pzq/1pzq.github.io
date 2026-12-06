#!/usr/bin/env python3
"""
format_posts.py — pzqy 博客自动整理排版工具
功能：
  1. 自动规范 Markdown 块级空行（代码块、标题、引用块、分割线前后补齐空行）
  2. 自动修复误带空格的加粗语法（如 `** 文字 **` -> `**文字**`）
  3. 自动整理所有代码块内部排版：
     - 统一 Tab -> 4 空格
     - 去除整体多余公共缩进 (textwrap.dedent)
     - 清理每行末尾多余空格 & 代码块首尾空行
     - JSON 代码块自动漂亮格式化 (indent=2)
     - 若本机已安装 black/ruff，自动用其格式化 Python 代码块（失败自动回退安全整理）
用法：
  python3 format_posts.py                  # 整理 _posts/ 下全部文章
  python3 format_posts.py _posts/xxx.md    # 仅整理指定文章
"""

import glob
import json
import re
import shutil
import subprocess
import sys
import textwrap


def format_python_optional(code: str) -> str:
    """若本机安装了 ruff 或 black，尝试规范化 Python 代码；否则原样返回。"""
    if shutil.which("ruff"):
        try:
            res = subprocess.run(
                ["ruff", "format", "--stdin-filename", "snippet.py", "-"],
                input=code, text=True, capture_output=True, timeout=3
            )
            if res.returncode == 0 and res.stdout.strip():
                return res.stdout.rstrip("\n")
        except Exception:
            pass
    elif shutil.which("black"):
        try:
            res = subprocess.run(
                ["black", "-q", "-"],
                input=code, text=True, capture_output=True, timeout=3
            )
            if res.returncode == 0 and res.stdout.strip():
                return res.stdout.rstrip("\n")
        except Exception:
            pass
    return code


def format_code_block(lang: str, code_lines: list[str]) -> list[str]:
    # 1. 统一 Tab -> 4 空格，清理行尾多余空白
    expanded = [line.expandtabs(4).rstrip() for line in code_lines]

    # 2. 去掉代码块首尾多余空行
    while expanded and expanded[0] == "":
        expanded.pop(0)
    while expanded and expanded[-1] == "":
        expanded.pop()

    if not expanded:
        return []

    # 3. 去除整体公共前导缩进
    text = textwrap.dedent("\n".join(expanded))

    # 4. 压缩代码块内部连续 3 行以上空行为 2 行
    text = re.sub(r"\n{3,}", "\n\n", text)

    lang_lower = (lang or "").strip().lower()

    # 5. JSON 自动美化
    if lang_lower in ("json", "jsonc"):
        try:
            obj = json.loads(text)
            text = json.dumps(obj, ensure_ascii=False, indent=2)
        except Exception:
            pass
    # 6. Python 可选调用 ruff/black 美化
    elif lang_lower in ("py", "python"):
        text = format_python_optional(text)

    return text.split("\n")


def fix_inline_bold(line: str) -> str:
    """修复 ** 文本** 或 **文本 ** 这类因多出空格导致无法加粗的语法，并规范 ../img/ 图片路径。"""
    # 自动将 ../img/... 或 (img/...) 转为根目录绝对路径 (/img/...)，避免上线后裂图
    line = re.sub(r'(!\[[^\]]*\]\()(?:\.\./)+img/', r'\1/img/', line)
    line = re.sub(r'(!\[[^\]]*\]\()img/', r'\1/img/', line)
    if "**" not in line:
        return line
    return re.sub(r"\*\*\s+([^*`]+?)\*\*|\*\*([^*`]+?)\s+\*\*",
                  lambda m: f"**{(m.group(1) or m.group(2)).strip()}**", line)


def format_markdown(text: str) -> str:
    lines = text.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    idx = 0

    # 保留 YAML Front Matter 原样
    if lines and lines[0].strip() == "---":
        out.append(lines[0])
        idx = 1
        while idx < len(lines):
            out.append(lines[idx])
            if lines[idx].strip() == "---":
                idx += 1
                break
            idx += 1

    while idx < len(lines):
        line = lines[idx]
        s = line.strip()

        # 处理围栏代码块 ```lang ... ```
        if s.startswith("```"):
            lang = s[3:].strip()
            code_buf: list[str] = []
            idx += 1
            while idx < len(lines) and not lines[idx].strip().startswith("```"):
                code_buf.append(lines[idx])
                idx += 1
            # 跳过结束的 ```
            if idx < len(lines) and lines[idx].strip().startswith("```"):
                idx += 1

            if out and out[-1].strip() != "":
                out.append("")
            out.append(f"```{lang}")
            out.extend(format_code_block(lang, code_buf))
            out.append("```")
            if idx < len(lines) and lines[idx].strip() != "":
                out.append("")
            continue

        # 分割线 *** / --- / ___
        if re.match(r"^(\*{3,}|-{3,}|_{3,})$", s):
            if out and out[-1].strip() != "":
                out.append("")
            out.append("---")
            if idx + 1 < len(lines) and lines[idx + 1].strip() != "":
                out.append("")
            idx += 1
            continue

        # 标题 # .. ######
        if re.match(r"^#{1,6}\s+", s):
            if out and out[-1].strip() != "":
                out.append("")
            out.append(line.rstrip())
            if idx + 1 < len(lines) and lines[idx + 1].strip() != "":
                out.append("")
            idx += 1
            continue

        # 引用块结束补空行
        if out and out[-1].lstrip().startswith(">") and s != "" and not line.lstrip().startswith(">"):
            out.append("")

        out.append(fix_inline_bold(line.rstrip()))
        idx += 1

    # 压缩正文连续多余空行（最多保留 1 行）
    cleaned: list[str] = []
    in_code = False
    blanks = 0
    for l in out:
        if l.strip().startswith("```"):
            in_code = not in_code
            blanks = 0
            cleaned.append(l)
            continue
        if in_code:
            cleaned.append(l)
            continue
        if l.strip() == "":
            blanks += 1
            if blanks <= 1:
                cleaned.append("")
        else:
            blanks = 0
            cleaned.append(l)

    return "\n".join(cleaned).rstrip() + "\n"


def main():
    targets = sys.argv[1:] if len(sys.argv) > 1 else sorted(glob.glob("_posts/*.md"))
    changed = 0
    for path in targets:
        try:
            old = open(path, encoding="utf-8").read()
            new = format_markdown(old)
            if new != old:
                open(path, "w", encoding="utf-8").write(new)
                print(f"   ✨ 已整理排版：{path}")
                changed += 1
        except Exception as e:
            print(f"   ⚠️ 跳过 {path}: {e}")
    if changed == 0:
        print("   ✅ 所有文章与代码块排版均已整洁规范")
    else:
        print(f"   ✅ 共完成 {changed} 篇文章的自动排版整理")


if __name__ == "__main__":
    main()
