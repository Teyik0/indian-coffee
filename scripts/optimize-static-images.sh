#!/usr/bin/env bash
set -euo pipefail

# Run locally after changing a root-level public WebP. Requires ImageMagick.
root_dir="$(cd "$(dirname "$0")/.." && pwd)"
output_dir="$root_dir/public/optimized"
mkdir -p "$output_dir"

for source in "$root_dir"/public/*.webp; do
  name="$(basename "$source" .webp)"
  width="$(magick identify -format '%w' "$source")"
  if (( width > 400 )); then
    widths=(480 800 1000)
  else
    widths=(240 400)
  fi

  for target_width in "${widths[@]}"; do
    magick "$source" -resize "${target_width}x>" -strip \
      -quality 72 -define webp:method=6 \
      "$output_dir/${name}-${target_width}.webp"
  done
done

magick "$root_dir/public/indian-coffee-logo.webp" -resize '96x>' -strip \
  -quality 72 -define webp:method=6 \
  "$output_dir/indian-coffee-logo-96.webp"
