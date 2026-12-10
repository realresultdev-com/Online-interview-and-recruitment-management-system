#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

mkdir -p "$ROOT_DIR/dist"
OUT_FILE="$ROOT_DIR/dist/OIRMS-OneClick-Package.zip"
rm -f "$OUT_FILE"

zip -r "$OUT_FILE" . \
  -x "*/node_modules/*" "node_modules/*" \
  -x ".git/*" "*/.git/*" \
  -x ".runtime/*" "dist/*" "logs/*" "*/coverage/*" \
  -x "client/dist/*" "database/*.sqlite*" \
  -x ".env" ".oirms_initialized" "*.log" \
  -x "server/uploads/resumes/*" "server/uploads/logos/*" "server/uploads/offers/*"

echo "Created ZIP package: $OUT_FILE"
