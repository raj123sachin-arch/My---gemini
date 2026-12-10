#!/usr/bin/env bash
set -euo pipefail

LLAMA_TAG="${LLAMA_TAG:-b5200}"
OUT_SO="llama-native/prebuilt/arm64-v8a/liblavanya_llama.so"

if [ -f "$OUT_SO" ] && [ -s "$OUT_SO" ]; then
  echo "Using cached $OUT_SO ($(du -h "$OUT_SO" | cut -f1))"
  exit 0
fi

# Locate Android NDK on GitHub Actions ubuntu-latest runner
NDK_ROOT="${ANDROID_NDK_LATEST_HOME:-${ANDROID_NDK_HOME:-}}"
if [ -z "$NDK_ROOT" ] && [ -d "${ANDROID_HOME:-/usr/local/lib/android/sdk}/ndk" ]; then
  NDK_ROOT="$(ls -d "${ANDROID_HOME:-/usr/local/lib/android/sdk}/ndk/"* | sort -V | tail -n 1)"
fi
if [ -z "$NDK_ROOT" ] || [ ! -f "$NDK_ROOT/build/cmake/android.toolchain.cmake" ]; then
  echo "ERROR: Android NDK not found! Checked NDK_ROOT=$NDK_ROOT"
  exit 1
fi
echo "Using Android NDK: $NDK_ROOT"

CMAKE_BIN="$(command -v cmake || true)"
if [ -z "$CMAKE_BIN" ] && [ -d "${ANDROID_HOME:-/usr/local/lib/android/sdk}/cmake" ]; then
  CMAKE_BIN="$(ls -d "${ANDROID_HOME:-/usr/local/lib/android/sdk}/cmake/"*/bin/cmake | sort -V | tail -n 1)"
fi
echo "Using CMake: $CMAKE_BIN"

WORK_DIR="/tmp/lavanya-llama-build"
rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR"

echo "Cloning llama.cpp tag $LLAMA_TAG..."
git clone --depth 1 --branch "$LLAMA_TAG" https://github.com/ggml-org/llama.cpp.git "$WORK_DIR/llama.cpp"

"$CMAKE_BIN" -S llama-native -B "$WORK_DIR/build-arm64" \
  -DCMAKE_TOOLCHAIN_FILE="$NDK_ROOT/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a \
  -DANDROID_PLATFORM=android-24 \
  -DCMAKE_BUILD_TYPE=Release \
  -DLLAMA_CPP_DIR="$WORK_DIR/llama.cpp"

"$CMAKE_BIN" --build "$WORK_DIR/build-arm64" --target lavanya_llama -j"$(nproc)"

mkdir -p "$(dirname "$OUT_SO")"
cp "$WORK_DIR/build-arm64/liblavanya_llama.so" "$OUT_SO"

# Strip debug symbols to minimize APK size
STRIP_BIN="$NDK_ROOT/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip"
if [ -x "$STRIP_BIN" ]; then
  "$STRIP_BIN" --strip-unneeded "$OUT_SO"
fi

ls -lh "$OUT_SO"
echo "Built self-contained arm64-v8a liblavanya_llama.so cleanly!"
