#!/bin/bash
# Quick stills: [REEL=name] [QUEUE=reel being drawn now] bash blender/test.sh <shot> "[1, 30, -1]" [scale] [extra json]. Takes its turn in the render queue if that is running, so only one Blender is ever open.
cd "$(dirname "$0")/.."; P=$(pwd -W); R="${REEL:-chernobyl}"; O="$P/out/$R"; Q="${QUEUE:-$R}"; T="$O/test-$1"; mkdir -p "$T"; rm -f "${T:?}"/*.png "${T:?}/job.json.done"
[ "$R" = chernobyl ] && E=shots || E="shots_$R"
echo "{\"shot\": \"$1\", \"frames\": $2, \"scale\": ${3:-40}, \"samples\": 10, \"shots\": \"$E\", \"dir\": \"$T\", \"cache\": \"$O/cache\", \"words\": \"$P/public/$R/words.json\"${4:+, $4}}" > "$T/job.json"
if powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object CommandLine -like '*film.mjs $Q*') { exit 0 } else { exit 1 }"; then
  { echo "? $T/job.json"; cat "$P/out/$Q/queue.txt"; } > "$P/out/$Q/queue.new" && mv "$P/out/$Q/queue.new" "$P/out/$Q/queue.txt"
  while [ ! -f "$T/job.json.done" ]; do sleep 2; done; sleep 1; cut -c1-2500 "$T/job.json.done"
else powershell -NoProfile -ExecutionPolicy Bypass -File blender/run.ps1 -Job "$T/job.json" -Limit 1500 | cut -c1-2500; fi
echo; cd "$T" && ls *.png | sed "s/.*/file '&'/" > l.txt && ffmpeg -v error -y -f concat -i l.txt -vf "tile=${COLS:-5}x${ROWS:-1}" -frames:v 1 -update 1 sheet.jpg
