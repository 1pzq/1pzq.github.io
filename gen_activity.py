#!/usr/bin/env python3
"""
gen_activity.py — 统计近 30 天内 _posts/ 推文每日提交次数与内容改动行数
输出到 _data/activity.json，供 /log/ 页面绘制 30 天数据分析图表。
"""

import json
import os
import subprocess
from datetime import datetime, timedelta


def main():
    today = datetime.now().date()
    days = [(today - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(29, -1, -1)]
    stats = {d: {"date": d, "commits": 0, "added": 0, "deleted": 0} for d in days}

    # 1. 从 git log 统计历史提交（仅限 _posts/ 推文）
    try:
        raw = subprocess.check_output(
            [
                "git", "log",
                "--since=32 days ago",
                "--date=format:%Y-%m-%d",
                "--pretty=format:===COMMIT===%ad",
                "--numstat",
                "--", "_posts/",
            ],
            text=True,
            stderr=subprocess.DEVNULL,
        )
    except Exception:
        raw = ""

    cur_date = None
    for line in raw.splitlines():
        if line.startswith("===COMMIT==="):
            cur_date = line.replace("===COMMIT===", "").strip()
            if cur_date in stats:
                stats[cur_date]["commits"] += 1
        elif cur_date in stats and "\t" in line:
            parts = line.split("\t")
            if len(parts) >= 2 and parts[0].isdigit() and parts[1].isdigit():
                stats[cur_date]["added"] += int(parts[0])
                stats[cur_date]["deleted"] += int(parts[1])

    # 2. 若当前工作区有尚未 commit 的 _posts/ 变动（在 publish.command 提交前调用时），一并计入今天
    try:
        porcelain = subprocess.check_output(
            ["git", "-c", "core.quotepath=false", "status", "-uall", "--porcelain", "--", "_posts/"],
            text=True,
            stderr=subprocess.DEVNULL,
        )
        pending_files = [l for l in porcelain.splitlines() if l.strip() and "D" not in l[:2]]
        if pending_files:
            today_str = today.strftime("%Y-%m-%d")
            stats[today_str]["commits"] += 1
            # 统计已追踪文件的 diff 行数 + 新文件的总行数
            diff_raw = subprocess.check_output(
                ["git", "diff", "--numstat", "--", "_posts/"],
                text=True,
                stderr=subprocess.DEVNULL,
            )
            for dl in diff_raw.splitlines():
                parts = dl.split("\t")
                if len(parts) >= 2 and parts[0].isdigit() and parts[1].isdigit():
                    stats[today_str]["added"] += int(parts[0])
                    stats[today_str]["deleted"] += int(parts[1])
            for pl in pending_files:
                if "?" in pl[:2]:
                    p = pl[3:].strip().strip('"')
                    if os.path.isfile(p):
                        with open(p, encoding="utf-8", errors="ignore") as f:
                            stats[today_str]["added"] += sum(1 for _ in f)
    except Exception:
        pass

    result = [stats[d] for d in days]
    os.makedirs("_data", exist_ok=True)
    with open("_data/activity.json", "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print(f"📊 已更新近 30 天推文提交数据分析 -> _data/activity.json")


if __name__ == "__main__":
    main()
