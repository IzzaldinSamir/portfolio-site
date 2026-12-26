#!/usr/bin/env bash
# Encode the 16-bit masters for the web. Usage: encode.sh <masters dir> <output dir>   Needs ffmpeg with libaom and libwebp.
# The small red and blue offset cancels browser rounding, so the picture's background equals --bg exactly.
set -euo pipefail
in=$1 out=$2; mkdir -p "$out"
avif() { ffmpeg -v error -y -i "$in/$1.png" -vf "format=rgb48le,lutrgb=r='val+120':b='val+120',scale=$2:-2:flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p10le" \
  -color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 -color_range tv -c:v libaom-av1 -still-picture 1 -cpu-used 4 -crf 10 -b:v 0 -frames:v 1 "$out/$1$3.00000000.avif"; }
webp() { ffmpeg -v error -y -i "$in/$1.png" -vf "scale=$2:-2:flags=lanczos+accurate_rnd,format=rgb24" -c:v libwebp -quality 88 -compression_level 6 -preset photo "$out/$1$3.00000000.webp"; }
for theme in light dark; do for state in broken spliced; do
  avif "fibre-$state-$theme" 3840 -3840 & avif "fibre-$state-$theme" 1920 -1920 & webp "fibre-$state-$theme" 1920 -1920 &
  avif "fibre-$state-phone-$theme" 1320 "" & webp "fibre-$state-phone-$theme" 1320 "" &
done; done; wait
