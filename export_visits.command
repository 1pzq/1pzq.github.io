#!/usr/bin/env bash
# ==========================================================================
# export_visits.command — pzqy 博客访客 IP 一键导出脚本（macOS 访达双击即可运行）
# ==========================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
DEFAULT_REPO_DIR="${HOME}/Practice/1pzq.github.io"
KEY_FILE="${SCRIPT_DIR}/.pzqy-visit-key"
if [ ! -f "${KEY_FILE}" ] && [ -f "${DEFAULT_REPO_DIR}/.pzqy-visit-key" ]; then
  KEY_FILE="${DEFAULT_REPO_DIR}/.pzqy-visit-key"
fi

ENDPOINT="https://pzqy-visit-log.pzqy-blog.workers.dev/export"
OUT_DIR="${HOME}/Desktop"
if [ ! -d "${OUT_DIR}" ]; then
  OUT_DIR="${SCRIPT_DIR}"
fi
STAMP="$(date '+%Y%m%d-%H%M%S')"
OUT_CSV="${OUT_DIR}/pzqy-visits-${STAMP}.csv"

echo "=========================================="
echo "  pzqy 博客访客 IP 一键导出工具"
echo "=========================================="
echo ""

if [ -f "${KEY_FILE}" ]; then
  EXPORT_KEY="$(tr -d '[:space:]' < "${KEY_FILE}")"
else
  read -r -s -p "请输入导出密钥 (EXPORT_KEY): " EXPORT_KEY
  echo ""
  if [ -z "${EXPORT_KEY}" ]; then
    echo "错误：密钥不能为空。"
    read -r -p "按回车键退出..."
    exit 1
  fi
  printf '%s\n' "${EXPORT_KEY}" > "${KEY_FILE}"
  chmod 600 "${KEY_FILE}"
  echo "已保存密钥至 ${KEY_FILE}（已被 .gitignore 忽略，不会上传仓库）。"
  echo ""
fi

TMP_JSON="$(mktemp /tmp/pzqy-visits.XXXXXX.json)"
trap 'rm -f "${TMP_JSON}"' EXIT

echo "正在从 Cloudflare 拉取最新访客记录..."
HTTP_CODE="$(curl -sS -w '%{http_code}' -o "${TMP_JSON}" \
  -H "Authorization: Bearer ${EXPORT_KEY}" \
  "${ENDPOINT}?format=json&limit=5000")" || {
  echo ""
  echo "请求失败：无法连接 ${ENDPOINT}，请检查网络。"
  read -r -p "按回车键退出..."
  exit 1
}

if [ "${HTTP_CODE}" != "200" ]; then
  echo ""
  echo "导出失败（HTTP ${HTTP_CODE}），请检查 ${KEY_FILE} 中的密钥是否正确。"
  read -r -p "按回车键退出..."
  exit 1
fi

TMP_JSON_PATH="${TMP_JSON}" OUT_CSV_PATH="${OUT_CSV}" python3 - <<'PY'
import csv
import json
import os
from collections import OrderedDict

with open(os.environ["TMP_JSON_PATH"], encoding="utf-8") as f:
    data = json.load(f)

rows = data.get("visits") or []
out_csv = os.environ["OUT_CSV_PATH"]

headers = [
    "ID", "访问时间(北京时间)", "IP地址", "IP归属地",
    "国家/地区", "省份", "城市", "运营商",
    "访问页面", "来源页面", "设备UA"
]

with open(out_csv, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f)
    w.writerow(headers)
    for r in rows:
        w.writerow([
            r.get("id", ""),
            r.get("visited_at", ""),
            r.get("ip", ""),
            r.get("address", ""),
            r.get("country", ""),
            r.get("region", ""),
            r.get("city", ""),
            r.get("isp", ""),
            r.get("path", ""),
            r.get("referrer", ""),
            r.get("ua", ""),
        ])

unique_ips = OrderedDict()
for r in rows:
    ip = r.get("ip", "")
    if ip and ip not in unique_ips:
        unique_ips[ip] = (r.get("address", ""), r.get("visited_at", ""))

print(f"\n导出成功！共 {len(rows)} 条访问记录，独立 IP {len(unique_ips)} 个。")
print(f"已保存表格至：{out_csv}\n")

if rows:
    print("【最近 15 条访问记录】")
    for r in rows[:15]:
        print(f"  [{r.get('visited_at', '')}]  {r.get('ip', ''):<16}  {r.get('address', '')}  ({r.get('path', '/')})")
    print("")
PY

if command -v open >/dev/null 2>&1; then
  open -R "${OUT_CSV}" >/dev/null 2>&1 || true
fi

read -r -p "按回车键关闭窗口..."
