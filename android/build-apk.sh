#!/usr/bin/env bash
# Reproducible build script for ROGai.apk (v2.0.0, targetSdk 34, minSdk 24)
# Requirements: JDK 17 (javac, keytool), Android SDK Build-Tools (aapt2, d8/r8, zipalign, apksigner), android-34 android.jar
# Usage:
#   export ANDROID_JAR=/path/to/platforms/android-34/android.jar
#   export R8_JAR=/path/to/r8.jar
#   export KEYSTORE_PATH=/path/to/your-release.jks
#   export KEYSTORE_PASS=your_store_password
#   export KEY_ALIAS=rogai
#   bash android/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"

: "${ANDROID_JAR:?Set ANDROID_JAR to your Android API 34 android.jar path}"
: "${R8_JAR:?Set R8_JAR to your d8/r8.jar path}"
: "${KEYSTORE_PATH:?Set KEYSTORE_PATH to your local PKCS12/JKS keystore (never commit it)}"
: "${KEYSTORE_PASS:?Set KEYSTORE_PASS}"
KEY_ALIAS="${KEY_ALIAS:-rogai}"

rm -rf build && mkdir -p build/gen build/obj build/dex build/flat
aapt2 compile --dir res -o build/flat/res.zip
aapt2 link -o build/unsigned.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets \
  --java build/gen --min-sdk-version 24 --target-sdk-version 34 --version-code 2 --version-name 2.0.0 build/flat/res.zip

javac --release 11 -cp "$ANDROID_JAR" -d build/obj build/gen/com/rivalog/rogai/R.java src/com/rivalog/rogai/MainActivity.java
java -cp "$R8_JAR" com.android.tools.r8.D8 --min-api 24 --lib "$ANDROID_JAR" --output build/dex build/obj/com/rivalog/rogai/*.class

python3 -c "import zipfile; zf=zipfile.ZipFile('build/unsigned.apk','a',zipfile.ZIP_DEFLATED); zf.write('build/dex/classes.dex','classes.dex'); zf.close()"
zipalign -f -p 4 build/unsigned.apk build/aligned.apk

apksigner sign --ks "$KEYSTORE_PATH" --ks-key-alias "$KEY_ALIAS" --ks-pass "pass:$KEYSTORE_PASS" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out ../ROGai.apk build/aligned.apk

apksigner verify --verbose ../ROGai.apk
sha256sum ../ROGai.apk
