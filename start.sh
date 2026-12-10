#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

mkdir -p "$ROOT_DIR/logs"
LOGFILE="$ROOT_DIR/logs/startup.log"

echo "================================================================"
echo "  OIRMS - Online Interview & Recruitment Management System"
echo "================================================================"
echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Starting OIRMS launcher..." >> "$LOGFILE"

echo "[Step 1/7] Checking Node.js installation..."

if [ -d "$ROOT_DIR/.runtime/node/bin" ]; then
  export PATH="$ROOT_DIR/.runtime/node/bin:$PATH"
fi

if ! command -v node >/dev/null 2>&1; then
  echo "  Node.js not found. Attempting automatic setup..."
  if ! curl -sfI --max-time 8 https://nodejs.org >/dev/null 2>&1; then
    echo ""
    echo "================================================================"
    echo "  PROBLEM: Node.js Missing and No Internet Connection"
    echo "================================================================"
    echo "  Please connect to the internet and run ./start.sh again,"
    echo "  or install Node.js 20 LTS manually from https://nodejs.org."
    echo "================================================================"
    exit 1
  fi

  OS="$(uname -s)"
  ARCH="$(uname -m)"
  if [ "$OS" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
    echo "  Installing Node.js 20 via Homebrew..."
    brew install node@20 >> "$LOGFILE" 2>&1 || true
    export PATH="/opt/homebrew/opt/node@20/bin:/usr/local/opt/node@20/bin:$PATH"
  fi

  if ! command -v node >/dev/null 2>&1; then
    NODE_VER="v20.18.1"
    if [ "$OS" = "Darwin" ]; then
      PKG_ARCH=$([ "$ARCH" = "arm64" ] && echo "darwin-arm64" || echo "darwin-x64")
    else
      PKG_ARCH=$([ "$ARCH" = "aarch64" ] && echo "linux-arm64" || echo "linux-x64")
    fi
    echo "  Downloading portable Node.js $NODE_VER ($PKG_ARCH) into .runtime/node..."
    mkdir -p "$ROOT_DIR/.runtime"
    curl -fsSL "https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-${PKG_ARCH}.tar.gz" -o "$ROOT_DIR/.runtime/node.tar.gz"
    tar -xzf "$ROOT_DIR/.runtime/node.tar.gz" -C "$ROOT_DIR/.runtime"
    mv "$ROOT_DIR/.runtime/node-${NODE_VER}-${PKG_ARCH}" "$ROOT_DIR/.runtime/node"
    rm -f "$ROOT_DIR/.runtime/node.tar.gz"
    export PATH="$ROOT_DIR/.runtime/node/bin:$PATH"
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  echo "PROBLEM: Node.js installation failed. Please install Node.js 20 LTS from https://nodejs.org."
  exit 1
fi

echo "  -> Node.js $(node -v) ready."
node "$ROOT_DIR/scripts/bootstrap.js"
