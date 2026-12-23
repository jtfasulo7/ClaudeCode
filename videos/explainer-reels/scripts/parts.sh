#!/usr/bin/env bash
# Final render of a daylight reel in short parts, so a stopped render only loses one part: bash scripts/parts.sh <Composition> <reel> <frames> [size]
# Finished parts are kept and skipped on the next run. At the end they are joined into out/<reel>/stems/footage.mp4.
set -eu
id=$1; reel=$2; total=$3; size=${4:-150}; dir="out/$reel/day"; mkdir -p "$dir" "out/$reel/stems"; list=(); n=0
for ((a = 0; a < total; a += size)); do
  b=$((a + size - 1)); ((b < total)) || b=$((total - 1)); f=$(printf '%s/%04d.mp4' "$dir" "$a"); list+=(-i "$f"); n=$((n + 1))
  [ -s "$f" ] && continue
  # a part needs about 2 GB; wait up to 10 minutes for 3 GB free, so the computer is never pushed
  for ((w = 0; w < 20; w++)); do free=$(powershell -NoProfile -Command '[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)' | tr -dc 0-9); ((${free:-9999} >= 3000)) && break; echo "$(date +%T) only $free MB free, waiting"; sleep 30; done
  for try in 1 2 3; do
    node node_modules/@remotion/cli/remotion-cli.js render src/index.tsx "$id" "$dir/tmp.mp4" --frames="$a-$b" --muted --crf=14 --x264-preset=veryfast --disallow-parallel-encoding --gl=angle --concurrency=1 --timeout=300000 '--props={"blur":3}' --log=error && mv "$dir/tmp.mp4" "$f" && break
    echo "part $a failed, try $try"; sleep 10
  done
  [ -s "$f" ] || exit 1; echo "$(date +%T) part $a-$b done"
done
v=""; c=""; for ((i = 0; i < n; i++)); do v+="[$i:v]settb=1/30,setpts=N[p$i];"; c+="[p$i]"; done
ffmpeg -v error -y "${list[@]}" -filter_complex "$v${c}concat=n=$n:v=1,setpts=N/30/TB[o]" -map '[o]' -r 30 -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p "out/$reel/stems/footage.mp4"
got=$(ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "out/$reel/stems/footage.mp4" | tr -dc 0-9); [ "$got" = "$total" ] || { echo "joined film has $got frames, not $total"; exit 1; }; echo "joined $got frames"
