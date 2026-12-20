"""Word timings for a narration recorded somewhere that gives none: py -3.13 scripts/align.py <reel> <audio> [speed]. Listens to it, matches what it hears to reels/<reel>/script.txt, writes public/<reel>/vo.mp3 and words.json."""
import difflib, json, re, subprocess, sys
from faster_whisper import WhisperModel

reel, audio, speed = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
out = f'public/{reel}/vo.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', audio, '-af', f'silenceremove=start_periods=1:start_threshold=-45dB,atempo={speed}', '-ar', '44100', '-b:a', '192k', out], check=True)
NUM = {'nine': '9', 'ten': '10', 'twentythree': '23', 'thirteen': '13', 'sixteen': '16', 'three': '3', 'four': '4', 'two': '2', 'one': '1', 'sixty': '60', 'tenth': '10th'}
key = lambda w: (lambda k: NUM.get(k, k))(re.sub(r"[^a-z0-9]", '', w.lower()))
marked = open(f'reels/{reel}/script.txt', encoding='utf8').read().split(); plain = [w.replace('*', '') for w in marked]
segs, _ = WhisperModel('small.en', compute_type='int8').transcribe(out, word_timestamps=True, condition_on_previous_text=False)
heard = [w for s in segs for w in s.words]; t = [None] * len(plain)
for a, b, n in difflib.SequenceMatcher(None, [key(w) for w in plain], [key(w.word) for w in heard], autojunk=False).get_matching_blocks():
    for i in range(n): t[a + i] = (heard[b + i].start, heard[b + i].end)
missing = [(i, plain[i]) for i, x in enumerate(t) if not x]; i = 0
while i < len(t):  # words heard differently share the gap between their neighbours by length
    if t[i]: i += 1; continue
    j = i
    while j < len(t) and not t[j]: j += 1
    s, e = t[i - 1][1] if i else 0, t[j][0] if j < len(t) else heard[-1].end; n = sum(len(w) for w in plain[i:j])
    for k in range(i, j): d = (e - s) * len(plain[k]) / n; t[k] = (s, s + d); s += d
    i = j
assert all(a[0] <= b[0] + .02 for a, b in zip(t, t[1:])), 'timings out of order'
json.dump([{'w': w, 'key': '*' in m, 's': round(float(a), 3), 'e': round(float(b), 3)} for w, m, (a, b) in zip(plain, marked, t)], open(f'public/{reel}/words.json', 'w', encoding='utf8'))
print(f'{len(plain)} words, ends {t[-1][1]:.2f}s, heard differently: {missing}')
