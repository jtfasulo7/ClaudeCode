"""Separate effects and music files for a Blender reel: py -3.13 scripts/mix.py <reel>. Cues are in reels/<reel>/cues.py, sounds in public/<reel>/fx. Both dip gently under each spoken phrase."""
import os, sys
from synth import *

reel = sys.argv[1]; conf = f"reels/{reel}/film.json"; tail = json.load(open(conf)).get("tail", 1.4) if os.path.exists(conf) else 1.4; fx, score = Track(reel, tail), Track(reel, tail); at, total = fx.at, fx.total; out = f"out/{reel}/stems"; os.makedirs(out, exist_ok=True)


def load(name):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"public/{reel}/fx/{name}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)


def bed(name, a, b, gain, up=.5, down=.6, track=fx):
    """Loops a sound from a to b, joining the loops with a one-second blend."""
    x, need, k = load(name), int((b - a) * SR), SR; ramp = np.sqrt(np.linspace(0, 1, k)); y = x
    while len(y) < need: y = np.concatenate([y[:-k], y[-k:] * ramp[::-1] + x[:k] * ramp, x[k:]])
    track.put(swell(y[:need], up, down), a, gain)


WHOOSH = .08  # JT, 2026-12-22: the set-change whoosh took over the frame. Capped at this gain, 1 s long, eased in.


def hit(name, when, gain, pan=0., cut=None, fade=.3):
    x = load(name); track = fx
    if name == "whoosh": gain, cut, fade = min(gain, WHOOSH), min(cut or 1.0, 1.0), .4  # a soft brush under the cut, never a blast
    x = swell(x[: int(cut * SR)] if cut else x, .12 if name == "whoosh" else .005, fade if cut else .15)  # every hit fades out, even when its file ends abruptly
    track.put(x, when, gain, pan)


def music(name, a, b, gain, up=1.5, down=1.5): bed(name, a, b, gain, up, down, score)


exec(open(f"reels/{reel}/cues.py", encoding="utf8").read())
both = Track(reel, tail); both.mix = fx.mix + score.mix; under = both.ride(16, most=7, carve=14)  # gentle, phrase-long dips; see Track.ride
for name, tr in (("effects", fx), ("music", score)):
    y = np.tanh(under(tr.mix)); assert np.isfinite(y).all() and np.abs(y).max() > .02, name
    with wave.open(f"{out}/{name}.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype("<i2")[: int(total * SR)].tobytes())
    print(name, f"{total:.1f}s peak {np.abs(y).max():.2f}")
