"""Places the 13 sheriff lines on the film's clock: py -3.13 reels/sheriff/voice.py. Radio lines get the radio filter. Writes public/sheriff/vo.mp3 and words.json (whisper timings per line)."""
import json, re, subprocess
from faster_whisper import WhisperModel
L = 'public/sheriff/lines'
LINES = [  # (file, start s, radio?, text with *key* word)
    ('01', 0.6, 0, "Oh, come on, that's *holding!*"), ('02', 10.6, 1, 'Is anybody else *seeing* this?'),
    ('03', 18.0, 1, 'Yeah, a few of us at the station. Looks like it came down a few miles outside of *town.*'),
    ('04', 24.6, 0, "I'm headed out there. Could use some *backup.*"), ('05', 27.8, 1, 'Couple units already rolling, *Sheriff.*'),
    ('06', 33.0, 1, 'Just pulled in, James... something does not look *right* out here.'), ('07', 38.0, 0, 'Stand by till I get *there.*'),
    ('08', 59.5, 0, "It's *hollow.*"), ('09', 63.0, 0, 'Over *here.*'), ('10', 65.5, 0, 'What is all *this?*'),
    ('11', 68.0, 0, "That's what came down. What's *left* of it."), ('13', 72.8, 0, 'Stay on the burnt ground. Nothing left there to *catch.*'),
    ('12', 82.5, 0, 'James... I think this is a whole lot *bigger* than we thought.')]
RADIO = 'highpass=f=350,lowpass=f=3000,acompressor=threshold=-20dB:ratio=6,volume=1.6,aecho=0.6:0.3:6:0.15'
m, words, ins, chains = WhisperModel('small.en', compute_type='int8'), [], [], []
for i, (f, at, radio, text) in enumerate(LINES):
    heard = [w for s in m.transcribe(f'{L}/{f}.mp3', word_timestamps=True)[0] for w in s.words]
    toks = text.split(); assert len(heard) == len(toks), (f, [w.word for w in heard])  # each line was checked word-perfect
    words += [{'w': t.replace('*', ''), 'key': '*' in t, 's': round(at + h.start, 3), 'e': round(at + h.end, 3)} for t, h in zip(toks, heard)]
    ins += ['-i', f'{L}/{f}.mp3']; chains.append(f"[{i}]{RADIO + ',' if radio else ''}adelay={int(at * 1000)}:all=1[a{i}]")
graph = ';'.join(chains) + ';' + ''.join(f'[a{i}]' for i in range(len(LINES))) + f'amix=inputs={len(LINES)}:normalize=0[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', graph, '-map', '[o]', '-ar', '44100', '-b:a', '192k', 'public/sheriff/vo.mp3'], check=True)
json.dump(words, open('public/sheriff/words.json', 'w', encoding='utf8')); print(len(words), 'words, ends', words[-1]['e'])
