#!/bin/bash
# Joins the test sheets of several shots into one picture: bash blender/look.sh <out.jpg> <shot> <shot> ...
cd "$(dirname "$0")/../out/chernobyl"; O=$1; shift; I=(); F=""; k=0
for t in "$@"; do I+=(-i "test-$t/sheet.jpg"); F+="[$k:v]scale=-1:640[v$k];"; k=$((k+1)); done
L=""; for ((i=0;i<k;i++)); do L+="[v$i]"; done
if [ $k = 1 ]; then ffmpeg -v error -y "${I[@]}" -vf scale=-1:640 "$O"; else ffmpeg -v error -y "${I[@]}" -filter_complex "$F${L}hstack=$k" "$O"; fi
