#!/bin/bash
# Optional read-only device checks, no settings changes or automatic privileges.
set -eu
cd "$(dirname "$0")/.."
: "${ANDROID_SERIAL:?set ANDROID_SERIAL to a test AVD}"
case "$ANDROID_SERIAL" in emulator-*) ;; *) echo 'Select a disposable AVD'; exit 1;; esac
test "$(adb shell getprop ro.kernel.qemu|tr -d '\r')" = 1
for prop in ro.build.version.release ro.build.version.sdk ro.product.cpu.abi sys.boot_completed; do
 printf "%s=" "$prop"; adb shell getprop "$prop"
done
adb shell wm size
adb shell wm density
adb shell pm list packages |grep -Ei 'opensky|webview|texttospeech|pico|speech|deskclock|calculator' || true
for svc in android.intent.action.TTS_SERVICE android.speech.RecognitionService; do
 adb shell cmd package query-services --brief -a "$svc" || true
done
