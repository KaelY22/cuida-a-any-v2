#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
src=public/assets/any/any_normal.webp
bg=0x1c1220
mkdir -p public/icons
make_icon() {
  local size=$1 inner=$2 out=$3
  ffmpeg -loglevel error -y -f lavfi -i "color=c=$bg:s=${size}x${size}" -i "$src" \
    -filter_complex "[1:v]scale=${inner}:${inner}[a];[0:v][a]overlay=(W-w)/2:(H-h)/2,format=rgba" \
    -frames:v 1 -update 1 "$out"
}
make_icon 512 420 public/icons/icon-512.png
make_icon 512 340 public/icons/maskable-512.png
make_icon 192 156 public/icons/icon-192.png
make_icon 180 148 public/icons/apple-touch-icon.png
