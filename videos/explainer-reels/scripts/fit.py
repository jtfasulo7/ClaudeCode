"""Fit a new narration onto a finished film's timing: py -3.13 scripts/fit.py <reel> <new words dir> <old words dir>.
Cuts the new take only in its real pauses (with short fades), so no word is clipped. Each piece starts where its words did in the old
take; it is sped up (at most 1.2x, 1.25x if the next would start late) when it would run into the next, and starts late only if it must."""
import json, subprocess, sys
import numpy as np
reel, new, old = sys.argv[1:4]; SR = 44100; F = SR // 100  # 10 ms frames
o, n = (json.load(open(f'{d}/words.json', encoding='utf8')) for d in (old, new)); assert [a['w'] for a in o] == [b['w'] for b in n], 'scripts differ'
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{new}/vo.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
db = 20 * np.log10(np.sqrt(np.convolve(x.astype(float) ** 2, np.ones(F) / F, 'same')[::F // 2]) + 1e-9)  # 5 ms hop
def pause(t0, t1, need=.08):  # middle of the longest stretch quieter than -45 dB (at least `need` long) between two times, else None
    q = db[max(0, int(t0 * 200)): int(t1 * 200)] < -45; best, run, at = 0, 0, None
    for j, v in enumerate(q):
        run = run + 1 if v else 0
        if run > best: best, at = run, max(0, int(t0 * 200)) + j - run / 2
    return at / 200 if best >= need * 200 else None  # a stop consonant's closure is shorter than a real pause
cuts, groups = [0.], [[0]]  # split only at a punctuation mark followed by a real pause
for e in [i for i, w in enumerate(o) if w['w'][-1] in '.?!,'][:-1]:
    t = pause(n[e]['e'] - .15, n[e + 1]['s'] + .15)
    if t is not None: cuts.append(t); groups.append([e + 1])
cuts.append(len(x) / SR)
total = o[-1]['e'] + 3; free = drift = 0.; out = np.zeros(int(total * SR) + 2 * SR, np.float32); words = []; fade = np.linspace(0, 1, int(.01 * SR), dtype=np.float32)
starts = [g[0] for g in groups] + [len(n)]
for k in range(len(groups)):
    s, e, a, b = starts[k], starts[k + 1] - 1, cuts[k], cuts[k + 1]
    seg = x[int(a * SR): int(b * SR)].copy(); seg[:len(fade)] *= fade; seg[-len(fade):] *= fade[::-1]
    lead, speak = n[s]['s'] - a, n[e]['e'] - a  # silence before the first word; time to the end of the last word
    at = max(0., o[s]['s'] - lead, free)
    nxt = o[starts[k + 2]]['s'] if k + 2 < len(groups) else total
    late = k + 1 < len(groups) and nxt - .1 - (at + speak / 1.2) < (n[starts[k + 2] - 1]['e'] - n[starts[k + 1]]['s']) / 1.2
    slot = (o[starts[k + 1]]['s'] if k + 1 < len(groups) else total) - .10 - (at + lead)
    r = min(1.25 if late else 1.2, max(1.0, (speak - lead) / max(slot, .1)))
    if r > 1.001: seg = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={r:.4f}', '-f', 'f32le', '-'], input=seg.tobytes(), capture_output=True, check=True).stdout, np.float32)
    i = int(at * SR); out[i: i + len(seg)] += seg[: len(out) - i]  # neighbours overlap only in silence
    free = at + speak / r + .06; drift = max(drift, at - (o[s]['s'] - lead))
    words += [{**w, 's': round(at + (w['s'] - a) / r, 3), 'e': round(at + (w['e'] - a) / r, 3)} for w in n[s: e + 1]]
    print(f'{o[s]["s"]:6.2f}  x{r:.2f}  {" ".join(w["w"] for w in n[s:e + 1])[:50]}')
end = int((words[-1]['e'] + .4) * SR); y = out[:end]; y[-len(fade):] *= fade[::-1]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '192k', f'public/{reel}/vo.mp3'], input=y.tobytes(), check=True)
json.dump(words, open(f'public/{reel}/words.json', 'w', encoding='utf8')); print(f'{len(groups)} pieces; ends {words[-1]["e"]:.2f}s (old {o[-1]["e"]:.2f}s), most a piece starts late: {drift:.2f}s')
