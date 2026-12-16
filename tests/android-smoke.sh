#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
: "${ANDROID_SERIAL:?Set ANDROID_SERIAL to a test emulator serial from adb devices}"
case "$ANDROID_SERIAL" in emulator-*) ;; *) echo "Only test emulators are accepted"; exit 1;; esac
adb get-state
api=$(adb shell getprop ro.build.version.sdk|tr -d '\r')
if (( api < 30 )); then echo 'Android 11+ required'; exit 1; fi
for edition in Access Research; do
 pkg="org.opensky.$(echo "$edition"|tr A-Z a-z)"
 adb install -r "dist/OpenSkyDive-$edition.apk"
 adb shell am start -W -n "$pkg/org.opensky.Home"
 sleep 3
 adb shell pidof "$pkg"
 adb shell dumpsys activity activities |grep -E 'mResumedActivity|topResumedActivity|ResumedActivity' |grep -F "$pkg/"
done
echo 'App,package,package_found,task_result'
node -e "for(let [a,b] of Object.entries(require('./uniapp/hybrid/html/catalog.json').apps)) console.log(a+','+b)" |
while IFS=, read -r app pkg;do
 if adb shell -n pm path "$pkg" |grep -q '^package:'; then found=yes; else found=no; fi
 echo "$app,$pkg,$found,UNTESTED"
done
