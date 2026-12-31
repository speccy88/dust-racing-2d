#!/bin/sh
# Rebuild the browser physics module from this directory. Requires Zig 0.14.1.
# Alternatively: python3 -m pip install --target build ziglang==0.14.1
set -eu
cd "$(dirname "$0")"
if [ -x build/ziglang/zig ]; then ZIG=build/ziglang/zig; else ZIG="${ZIG:-zig}"; fi
"$ZIG" c++ -target wasm32-freestanding -O3 -std=c++17 -nostdlib -fno-exceptions -fno-rtti -fno-builtin -Wl,--no-entry -Wl,--export=update -Wl,--export=aiSteer -Wl,--export=state -Wl,--export-memory -Wl,--strip-all physics.cpp gearbox.cpp -o physics.wasm
