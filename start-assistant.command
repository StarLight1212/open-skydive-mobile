#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH:/Applications/ChatGPT.app/Contents/Resources"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0])<22?1:0)' 2>/dev/null; then
 echo '请先安装 Node.js 22 或更高版本。'
 exit 1
fi
node tools/extension.mjs
echo '本机助手：http://127.0.0.1:8787/  练习预约：http://127.0.0.1:8787/practice'
echo '浏览器加载 dist/ListenWeb。配对码只给自己的手机和扩展，按 Control+C 退出。'
exec node gateway/server.mjs
