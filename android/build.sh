#!/bin/bash
set -eu
cd "$(dirname "$0")"
node ../tools/catalog.mjs --check
: "${JAVA_HOME:?Set JAVA_HOME to JDK 17}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="${BT:-${ANDROID_HOME:-}/build-tools/35.0.1}"
PLATFORM="${PLATFORM:-${ANDROID_HOME:-}/platforms/android-35/android.jar}"
LIB="$BT/lib"
if [[ -e "$BT/d8.jar" ]]; then LIB="$BT"; fi
mkdir -p ../dist
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
mkdir "$D/classes"
KEY="${SKY_KEYSTORE:-$HOME/.android/opensky-test.p12}"
mkdir -p "$(dirname "$KEY")"
export SKY_PASS="${SKY_PASS:-android}"
if [[ ! -f "$KEY" ]]; then
 keytool -genkeypair -keystore "$KEY" -storepass:env SKY_PASS -alias sky -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=OpenSky local test'
fi
if [[ -n "${ECJ:-}" ]]; then
 java -jar "$ECJ" -1.8 -proc:none -encoding UTF-8 -classpath "$PLATFORM" -d "$D/classes" src/org/opensky/*.java
else
 javac --release 8 -encoding UTF-8 -classpath "$PLATFORM" -d "$D/classes" src/org/opensky/*.java
fi
(cd "$D/classes" && zip -qr "$D/classes.jar" org)
java -Xmx384m -cp "$LIB/d8.jar" com.android.tools.r8.D8 --min-api 30 --lib "$PLATFORM" --output "$D" "$D/classes.jar"
"$BT/aapt2" compile --dir res -o "$D/res.zip"
for name in Research Access; do
 id=$(echo "$name" | tr A-Z a-z)
 sed "s/VARIANT/$id/g;s/PRODUCT/$name/g" Manifest.xml > "$D/AndroidManifest.xml"
 "$BT/aapt2" link -I "$PLATFORM" --manifest "$D/AndroidManifest.xml" -A ../uniapp/hybrid/html -o "$D/base.apk" "$D/res.zip"
 zip -jq "$D/base.apk" "$D/classes.dex"
 "$BT/zipalign" -f 4 "$D/base.apk" "$D/aligned.apk"
 apk="../dist/OpenSkyDive-$name.apk"
 java -jar "$LIB/apksigner.jar" sign --ks "$KEY" --ks-pass env:SKY_PASS --v4-signing-enabled false --out "$apk" "$D/aligned.apk"
 java -jar "$LIB/apksigner.jar" verify --verbose "$apk"
 "$BT/aapt2" dump badging "$apk" | head -1
done
