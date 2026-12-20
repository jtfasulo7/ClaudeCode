"""Fit a new narration onto a finished film's timing: py -3.13 scripts/fit.py <reel> <new words dir> <old words dir>.
Each phrase starts where the old one did; it is sped up (at most 1.2x) when it would run into the next, and starts a little late only if it still cannot fit."""
import json, subprocess, sys
import numpy as np
reel, new, old = sys.argv[1:4]; SR = 44100
o, n = (json.load(open(f'{d}/words.json', encoding='utf8')) for d in (old, new)); assert [a['w'] for a in o] == [b['w'] for b in n], 'scripts differ'
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{new}/vo.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
ends = [i for i, w in enumerate(o) if w['w'][-1] in '.?!,']; starts = [0] + [e + 1 for e in ends[:-1]]
total = o[-1]['e'] + 3; free = drift = 0.; out = np.zeros(int(total * SR) + SR, np.float32); words = []
for k, (s, e) in enumerate(zip(starts, ends)):
    a, b = max(0., n[s]['s'] - .04), n[e]['e'] + .12; seg = x[int(a * SR): int(b * SR)]
    at = max(0., o[s]['s'] - .04, free)  # may start a little late if the last sentence ran over; catches up in the pauses
    slot = (o[starts[k + 1]]['s'] if k + 1 < len(starts) else total) - .10 - at
    late = (o[starts[k + 2]]['s'] if k + 2 < len(starts) else total) - .10 - at - (b - a) / 1.2 < (n[ends[k + 1]]['e'] - n[starts[k + 1]]['s']) / 1.2 if k + 1 < len(starts) else False
    r = min(1.25 if late else 1.2, max(1.0, (b - a) / slot))  # a touch faster only when the next phrase would start late
    if r > 1.001: seg = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={r:.4f}', '-f', 'f32le', '-'], input=seg.tobytes(), capture_output=True, check=True).stdout, np.float32)
    i = int(at * SR); free = at + len(seg) / SR + .06; drift = max(drift, at - (o[s]['s'] - .04)); out[i: i + len(seg)] += seg[: len(out) - i]
    words += [{**w, 's': round(at + (w['s'] - a) / r, 3), 'e': round(at + (w['e'] - a) / r, 3)} for w in n[s: e + 1]]
    print(f'{o[s]["s"]:6.2f}  x{r:.2f}  {" ".join(w["w"] for w in n[s:e + 1])[:50]}')
end = int((words[-1]['e'] + .3) * SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '192k', f'public/{reel}/vo.mp3'], input=out[:end].tobytes(), check=True)
json.dump(words, open(f'public/{reel}/words.json', 'w', encoding='utf8')); print(f'ends {words[-1]["e"]:.2f}s (old {o[-1]["e"]:.2f}s), most a sentence starts late: {drift:.2f}s')
