#!/usr/bin/env bash
# SpriteTool build: Rust (arm64) + Java shell -> dist/SpriteTool.apk
# Fully offline: cargo --offline, zero Rust dependencies, no Gradle.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK="${ANDROID_SDK:-$HOME/workspace/tools/android-sdk}"
NDK_VERSION="${NDK_VERSION:-27.3.13750724}"
BUILD_TOOLS_VERSION="${BUILD_TOOLS_VERSION:-36.0.0}"
JDK="${JDK17:-$HOME/workspace/tools/jdk17}"
CARGO="${CARGO:-$HOME/.cargo/bin/cargo}"

NDK_BIN="$SDK/ndk/$NDK_VERSION/toolchains/llvm/prebuilt/linux-x86_64/bin"
BUILD_TOOLS="$SDK/build-tools/$BUILD_TOOLS_VERSION"
ANDROID_JAR="$SDK/platforms/android-36/android.jar"
BUILD="$ROOT/build"
DIST="$ROOT/dist"
KEYSTORE="$ROOT/debug.keystore"

export JAVA_HOME="$JDK"
export PATH="$JDK/bin:$PATH"

for tool in "$CARGO" "$JDK/bin/javac" "$JDK/bin/keytool" \
            "$BUILD_TOOLS/aapt2" "$BUILD_TOOLS/d8" "$BUILD_TOOLS/zipalign" \
            "$BUILD_TOOLS/apksigner" "$ANDROID_JAR" \
            "$NDK_BIN/aarch64-linux-android29-clang" "$NDK_BIN/llvm-strip"; do
    if [ ! -e "$tool" ]; then
        echo "ERROR: missing tool: $tool" >&2
        exit 1
    fi
done

mkdir -p "$BUILD" "$DIST"

# Placeholder UI only if the real assets/index.html does not exist yet.
# Never overwrite an existing index.html (owned by the UI work).
if [ ! -f "$ROOT/android/assets/index.html" ]; then
    echo ">> assets/index.html not found, creating placeholder"
    mkdir -p "$ROOT/android/assets"
    cat > "$ROOT/android/assets/index.html" <<'HTML'
<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SpriteTool</title>
<style>body{font-family:sans-serif;background:var(--bg,#141218);color:var(--on-surface,#eee);
display:flex;align-items:center;justify-content:center;height:100vh;margin:0}
h1{color:var(--accent,#d0bcff)}</style></head>
<body><div><h1>SpriteTool</h1><p>Placeholder — UI belum terpasang.</p></div></body>
</html>
HTML
fi

echo ">> Rust core (aarch64-linux-android, release)"
CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$NDK_BIN/aarch64-linux-android29-clang" \
    "$CARGO" build --offline --release \
    --manifest-path "$ROOT/rust/Cargo.toml" \
    --target aarch64-linux-android

mkdir -p "$BUILD/lib/arm64-v8a"
cp "$ROOT/rust/target/aarch64-linux-android/release/libspritetool.so" \
   "$BUILD/lib/arm64-v8a/libspritetool.so"
"$NDK_BIN/llvm-strip" "$BUILD/lib/arm64-v8a/libspritetool.so"

echo ">> Resources + manifest (aapt2)"
rm -rf "$BUILD/classes" "$BUILD/dex"
mkdir -p "$BUILD/classes" "$BUILD/dex"
"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/android/res" -o "$BUILD/res.zip"
"$BUILD_TOOLS/aapt2" link \
    -o "$BUILD/unsigned.apk" \
    -I "$ANDROID_JAR" \
    --manifest "$ROOT/android/AndroidManifest.xml" \
    -A "$ROOT/android/assets" \
    "$BUILD/res.zip"

echo ">> Java shell (javac, source/target 8 against android.jar)"
# shellcheck disable=SC2046
"$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 \
    -classpath "$ANDROID_JAR" \
    -d "$BUILD/classes" \
    $(find "$ROOT/android/java" -name '*.java')

echo ">> Dex (d8, min-api 29)"
# shellcheck disable=SC2046
"$BUILD_TOOLS/d8" --release --min-api 29 \
    --lib "$ANDROID_JAR" \
    --output "$BUILD/dex" \
    $(find "$BUILD/classes" -name '*.class')

echo ">> Package classes.dex + native lib"
python3 - "$BUILD/unsigned.apk" "$BUILD/dex/classes.dex" \
        "$BUILD/lib/arm64-v8a/libspritetool.so" <<'PY'
import sys, zipfile
apk, dex, so = sys.argv[1], sys.argv[2], sys.argv[3]
with zipfile.ZipFile(apk, "a") as z:
    z.write(dex, "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
    # Stored uncompressed so it can be page-aligned and loaded in place.
    z.write(so, "lib/arm64-v8a/libspritetool.so", compress_type=zipfile.ZIP_STORED)
PY

"$BUILD_TOOLS/zipalign" -p -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
    echo ">> Generating debug keystore"
    "$JDK/bin/keytool" -genkeypair -v \
        -keystore "$KEYSTORE" \
        -alias androiddebugkey \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -storepass android -keypass android \
        -dname "CN=Android Debug,O=SpriteTool,C=ID" >/dev/null
fi

echo ">> Sign"
"$BUILD_TOOLS/apksigner" sign \
    --ks "$KEYSTORE" \
    --ks-pass pass:android \
    --key-pass pass:android \
    --out "$DIST/SpriteTool.apk" \
    "$BUILD/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$DIST/SpriteTool.apk" | head -n 5
echo ">> Done: $DIST/SpriteTool.apk ($(stat -c%s "$DIST/SpriteTool.apk") bytes)"
