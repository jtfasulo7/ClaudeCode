#!/bin/bash
# Several quick stills in one go, stacked into out/<reel>/all.jpg: REEL=nfl QUEUE=dyatlov bash blender/tests.sh 'signals [5,60]' 'gap [10]' ...
cd "$(dirname "$0")/.."; O=out/$REEL; mkdir -p $O; rm -f $O/row*.jpg; i=0
for a in "$@"; do COLS=$(tr -cd , <<< "$a" | wc -c); COLS=$((COLS + 1)) bash blender/test.sh ${a%% *} "${a#* }" 45 > /dev/null & sleep 4; done; wait
for a in "$@"; do s=${a%% *}; grep -q error $O/test-$s/job.json.done && cut -c1-1500 $O/test-$s/job.json.done; ffmpeg -v error -y -i $O/test-$s/sheet.jpg -vf "scale=-1:480" -frames:v 1 -update 1 $O/row$((100 + i)).jpg; i=$((i + 1)); done
py -3.13 - $O <<'P'
import sys, glob; from PIL import Image
r = [Image.open(f) for f in sorted(glob.glob(sys.argv[1] + '/row*.jpg'))]; lines = [[]]
for im in r:
    if sum(x.width for x in lines[-1]) + im.width > 2200: lines.append([])
    lines[-1].append(im)
o = Image.new('RGB', (max(sum(x.width for x in l) for l in lines), 480 * len(lines))); 
for j, l in enumerate(lines):
    x = 0
    for im in l: o.paste(im, (x, 480 * j)); x += im.width
o.save(sys.argv[1] + '/all.jpg')
P
