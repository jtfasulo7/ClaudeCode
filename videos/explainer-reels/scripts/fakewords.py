"""Stand-in word timings so pictures can be built before the voice exists: py -3.13 scripts/fakewords.py <reel> [words a second].
Reads reels/<reel>/script.txt, writes public/<reel>/words.json. align.py overwrites it once the real voice is in."""
import json, os, sys
reel, rate = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 3.2
marked, t, out = open(f'reels/{reel}/script.txt', encoding='utf8').read().split(), 0.3, []
for m in marked:
    w = m.replace('*', ''); d = 0.12 + len(w) * 0.045
    out.append({'w': w, 'key': '*' in m, 's': round(t, 3), 'e': round(t + d, 3)}); t += 1 / rate + len(w) * 0.012 + (0.35 if w[-1] in '.?!' else 0.12 if w[-1] in ',:' else 0)
os.makedirs(f'public/{reel}', exist_ok=True); json.dump(out, open(f'public/{reel}/words.json', 'w', encoding='utf8'))
print(f'{len(out)} words, ends {out[-1]["e"]:.1f}s (stand-in)')
