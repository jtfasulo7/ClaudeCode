"""Open silent beats in a reel's narration without touching the words: python scripts/gaps.py <reel> word:nth:seconds ...
Each gap starts halfway through the pause after that word (nth = which time it is said, from 0). Keeps vo-raw.mp3 / words-raw.json the first time."""
import json, os, subprocess, sys
reel, specs = sys.argv[1], sys.argv[2:]; d = f'public/{reel}'
if not os.path.exists(f'{d}/vo-raw.mp3'): os.replace(f'{d}/vo.mp3', f'{d}/vo-raw.mp3'); os.replace(f'{d}/words.json', f'{d}/words-raw.json')
W = json.load(open(f'{d}/words-raw.json', encoding='utf-8')); cuts = []
for sp in specs:
    w, n, sec = sp.split(':'); n = int(n); sec = float(sec)
    if w == '^': cuts.append((0.0, sec, -1)); continue
    i = [k for k, x in enumerate(W) if x['w'].strip('.,!?*').lower() == w][n]
    at = W[i]['e'] if i + 1 == len(W) else (W[i]['e'] + W[i + 1]['s']) / 2; cuts.append((at, sec, i))
cuts.sort(); assert all(a[0] < b[0] for a, b in zip(cuts, cuts[1:]))
parts, t0, f = [], 0.0, []
for at, sec, i in cuts:
    if at > t0: f.append(f"[0]atrim={t0}:{at},asetpts=N/SR/TB[p{len(parts)}]"); parts.append(f'p{len(parts)}')
    f.append(f"anullsrc=r=44100:cl=mono,atrim=0:{sec}[p{len(parts)}]"); parts.append(f'p{len(parts)}'); t0 = at
f.append(f"[0]atrim={t0},asetpts=N/SR/TB[p{len(parts)}]"); parts.append(f'p{len(parts)}')
f.append(''.join(f'[{p}]' for p in parts) + f'concat=n={len(parts)}:v=0:a=1,aformat=sample_rates=44100:channel_layouts=mono[o]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/vo-raw.mp3', '-filter_complex', ';'.join(f), '-map', '[o]', '-b:a', '192k', f'{d}/vo.mp3'], check=True)
for x in W:
    add = sum(sec for at, sec, i in cuts if x['s'] >= at); x['s'] = round(x['s'] + add, 3); x['e'] = round(x['e'] + add, 3)
json.dump(W, open(f'{d}/words.json', 'w', encoding='utf-8'), indent=0); print('ends at', W[-1]['e'], 'gaps', [(round(a, 2), s) for a, s, i in cuts])
