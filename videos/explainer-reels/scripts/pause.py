"""Silences the story needs, cut into a narration: py -3.13 scripts/pause.py <reel>, straight after align.py. reels/<reel>/pauses.json lists [word, seconds, which one (default first)]; each silence goes after that word."""
import json, subprocess, sys
import numpy as np
reel = sys.argv[1]; SR = 44100; vo, wj = f'public/{reel}/vo.mp3', f'public/{reel}/words.json'; words = json.load(open(wj, encoding='utf8'))
assert not any(w.get('moved') for w in words), 'already paused: run align.py again first'
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); cuts = []
for word, secs, *nth in json.load(open(f'reels/{reel}/pauses.json', encoding='utf8')):
    i = [k for k, w in enumerate(words) if w['w'] == word][nth[0] if nth else 0]; a, b = words[i]['e'] - .12, words[i + 1]['s'] + .25; hop = SR // 100; s = x[int(a * SR):int(b * SR)]; e = np.convolve([np.abs(s[k:k + hop]).mean() for k in range(0, len(s) - hop, hop)], np.ones(5) / 5, 'same'); e[:2] = e[-2:] = 9
    t = a + (e.argmin() + .5) / 100; cuts.append((t, secs, i)); print(f'{word} after word {i}: {t:.2f}s, level there {e.min():.4f}')
cuts.sort(); out, last = [], 0; fade = np.linspace(1, 0, SR // 100)
for t, secs, i in cuts:
    s = x[last:int(t * SR)].copy(); s[-len(fade):] *= fade; out += [s, np.zeros(int(secs * SR), np.float32)]; last = int(t * SR)
    for w in words[i + 1:]: w['s'] = round(w['s'] + secs, 3); w['e'] = round(w['e'] + secs, 3); w['moved'] = True
    words[i]['e'] = round(min(words[i]['e'], t + sum(c[1] for c in cuts if c[2] < i)), 3)
out.append(x[last:]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '192k', vo], input=np.concatenate(out).tobytes(), check=True); json.dump(words, open(wj, 'w', encoding='utf8')); print(f"last word ends {words[-1]['e']:.2f}s")
