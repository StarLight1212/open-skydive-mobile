#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
ROOT="$PWD"
LOCAL="${SKY_RUNTIME_DIR:-../../work}"
export SKY_RUNTIME_DIR="$(cd "$LOCAL" && pwd)"
if [[ ! -x "$SKY_RUNTIME_DIR/android-sdk/emulator/emulator" ]]; then
 echo "此入口需本机已部署的 Sky AVD，其他电脑请按 README 安装"
 exit 1
fi
(
 cd "$SKY_RUNTIME_DIR"
 source env.sh
 adb start-server
 if ! adb devices |grep -q '^emulator-5560[[:space:]]'; then
   emulator -avd Sky -port 5560 -no-snapshot -no-boot-anim -no-metrics -gpu auto > sky-window.log 2>&1 &
 fi
 for i in {1..90}; do
  test "$(adb -s emulator-5560 shell getprop sys.boot_completed 2>/dev/null|tr -d '\r')" != 1 || break
  sleep 2
 done
 if ! adb -s emulator-5560 emu avd name |grep -q '^Sky';then echo '未能识别 Sky 模拟器，未安装。';exit 1;fi
 for variant in Access Research;do
  adb -s emulator-5560 install -r "$ROOT/dist/OpenSkyDive-$variant.apk"
 done
 adb -s emulator-5560 shell am start -n org.opensky.access/org.opensky.Home
)
exec bash gateway/local-mac.sh
