#!/bin/bash
# Contact sheet of drawn pictures: bash scripts/sheet.sh <reel> <first> <last> <every> [columns]. Writes out/<reel>/check.jpg
cd "$(dirname "$0")/../out/$1/film" && for i in $(seq $2 $4 $3); do f=$(printf %05d.png $i); [ -f $f ] && echo "file 'film/$f'"; done > ../check.txt; cd .. && N=$(wc -l < check.txt) && C=${5:-8} && ffmpeg -v error -y -f concat -safe 0 -i check.txt -vf "scale=240:-1,tile=${C}x$(( (N + C - 1) / C ))" -frames:v 1 -update 1 check.jpg
