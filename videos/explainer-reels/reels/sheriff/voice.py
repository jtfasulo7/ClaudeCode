"""Places the 12 sheriff lines on the film's clock: py -3.13 reels/sheriff/voice.py. Radio lines get the radio filter. Writes public/sheriff/vo.mp3 and words.json (whisper timings per line)."""
import json, subprocess
import numpy as np
from faster_whisper import WhisperModel
L = 'public/sheriff/lines'
LINES = [  # (file, start s, radio?, text with *key* word). 01 and 02 are cut: the film opens on 14, James into his radio
    ('14', 0.75, 0, 'Are you guys *seeing* this?'),
    ('03', 6.7, 1, 'Yeah, a few of us at the station. Looks like it came down a few miles outside of *town.*'),
    ('04', 13.2, 0, "I'm headed out there. Could use some *backup.*"), ('05', 16.4, 1, 'Couple units already rolling, *Sheriff.*'),
    ('06', 21.6, 1, 'Just pulled in, James... something does not look *right* out here.'), ('07', 26.6, 0, 'Stand by till I get *there.*'),
    ('08', 48.1, 0, "It's *hollow.*"), ('09', 51.6, 0, 'Over *here.*'), ('10', 54.1, 0, 'What is all *this?*'),
    ('11', 56.6, 0, "That's what came down. What's *left* of it."), ('13', 61.5, 0, 'Stay on the burnt ground. Nothing left there to *catch.*'),
    ('12', 74.6, 0, 'James... I think this is a whole lot *bigger* than we thought.')]


def boost(f, radio, to=-19.0):
    """dB that brings the spoken part of a line to one shared level (James was recorded 4 to 8 dB under the others), measured after the radio filter, which alone took 20 dB off. The whisper stays 2 dB lower."""
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{L}/{f}.mp3', '-af', RADIO if radio else 'anull', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    e = np.array([np.mean(y[i:i + 800] ** 2) for i in range(0, len(y) - 800, 800)]); return (to - 2 if f == '08' else to) - 10 * np.log10(e[e > e.max() * .02].mean())


RADIO = 'highpass=f=350,lowpass=f=3000,acompressor=threshold=-20dB:ratio=6,volume=1.6,aecho=0.6:0.3:6:0.15'
m, words, ins, chains = WhisperModel('small.en', compute_type='int8'), [], [], []
for i, (f, at, radio, text) in enumerate(LINES):
    heard = [w for s in m.transcribe(f'{L}/{f}.mp3', word_timestamps=True)[0] for w in s.words]
    toks = text.split(); assert len(heard) == len(toks), (f, [w.word for w in heard])  # each line was checked word-perfect
    words += [{'w': t.replace('*', ''), 'key': '*' in t, 's': round(at + h.start, 3), 'e': round(at + h.end, 3)} for t, h in zip(toks, heard)]
    ins += ['-i', f'{L}/{f}.mp3']; chains.append(f"[{i}]{RADIO + ',' if radio else ''}volume={boost(f, radio):.1f}dB,alimiter=limit=0.7:level=0,adelay={int(at * 1000)}:all=1[a{i}]")
graph = ';'.join(chains) + ';' + ''.join(f'[a{i}]' for i in range(len(LINES))) + f'amix=inputs={len(LINES)}:normalize=0[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', graph, '-map', '[o]', '-ar', '44100', '-b:a', '192k', 'public/sheriff/vo.mp3'], check=True)
json.dump(words, open('public/sheriff/words.json', 'w', encoding='utf8')); print(len(words), 'words, ends', words[-1]['e'])
