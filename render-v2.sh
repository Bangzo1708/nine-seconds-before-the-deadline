#!/usr/bin/env bash
# render-v2.sh — render nine-seconds v2 (festive) into /tmp/nine-seconds-v2.mp4.
# Segment A (0-6.5 s) is rebuilt from scratch by render-v2.fc; segment B
# (6.5-9.0 s) is v1's end card, spliced untouched. Run from this directory.
set -euo pipefail
cd "$(dirname "$0")"
node make-audio-v2.mjs
ffmpeg -y -v error \
  -i nine-seconds.mp4 \
  -f lavfi -i "color=c=0x2a0a4a:s=1080x1920:r=60:d=6.5" \
  -i /tmp/audio-v2.wav \
  -filter_complex_script render-v2.fc \
  -map "[vout]" -map "[aout]" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 60 \
  -c:a aac -b:a 192k -movflags +faststart \
  /tmp/nine-seconds-v2.mp4
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,duration -show_entries format=duration,size -of default=noprint_wrappers=1 /tmp/nine-seconds-v2.mp4
