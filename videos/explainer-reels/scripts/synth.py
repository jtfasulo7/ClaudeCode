"""Sound-effect toolkit: every sound is synthesised and placed on its spoken word."""
import json, re, subprocess, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(d * SR)) / SR


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * np.exp(-((np.log2(np.maximum(f, 1)) - np.log2((lo * hi) ** 0.5)) / np.log2(hi / lo) * 2) ** 2), len(x))


def noise(d, lo, hi):
    return band(rng.standard_normal(int(d * SR)), lo, hi)


def whoosh(d, lo=250, hi=2400):
    return noise(d, lo, hi) * np.sin(np.pi * t(d) / d) ** 2.5


def clunk(f=70, d=0.6):
    x = t(d)
    body = np.sin(2 * np.pi * (f * x + 30 * np.exp(-x * 40) / 40)) * np.exp(-x * 11)
    ring = sum(np.sin(2 * np.pi * h * x) * np.exp(-x * (14 + h / 300)) for h in (417, 713, 1129, 1873)) * 0.12
    return body + ring + band(rng.standard_normal(len(x)), 800, 5000) * np.exp(-x * 90) * 4


def tap(f=900, d=0.16):
    x = t(d)
    return np.sin(2 * np.pi * f * x) * np.exp(-x * 45) + 0.4 * np.sin(2 * np.pi * f * 2.3 * x) * np.exp(-x * 70) + rng.standard_normal(len(x)) * np.exp(-x * 350) * 0.5


def bubble(f=600, d=0.09):
    """A real bubble rings at one note that climbs as it nears the surface."""
    x = t(d)
    return np.sin(2 * np.pi * (f * x + f * 2.2 * x * x)) * np.exp(-x * 42) * np.minimum(1, x * 900)


def swell(sound, up=0.3, down=0.4):
    x = t(len(sound) / SR)[: len(sound)]
    return sound[: len(x)] * np.minimum(1, x / up) * np.minimum(1, (len(sound) / SR - x) / down).clip(0)


class Track:
    def __init__(self, reel, tail=1.3):
        self.reel, self.words = reel, json.load(open(f"public/{reel}/words.json"))
        self.total = self.words[-1]["e"] + tail
        self.mix = np.zeros((int(self.total * SR) + SR, 2))

    def at(self, text, nth=0):
        return [w["s"] for w in self.words if re.sub(r"[^a-z0-9']", "", w["w"].lower()) == text][nth]

    def put(self, sound, when, gain=1.0, pan=0.0):
        i = max(0, int(when * SR))
        s = (sound / (np.abs(sound).max() + 1e-9) * gain)[: len(self.mix) - i]
        self.mix[i : i + len(s)] += np.stack([s * (1 - max(0, pan)), s * (1 + min(0, pan))], 1)

    def duck(self, clear=13):
        """Dip the effects while the voice speaks, so it stays `clear` dB above them in the range that carries speech."""
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"public/{self.reel}/vo.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        voice = np.zeros(len(self.mix))
        v = np.frombuffer(raw, np.float32)[: len(voice)]
        voice[: len(v)] = v
        smooth = lambda x, d: np.convolve(np.pad(x, int(d * 50), mode="edge"), np.ones(2 * int(d * 50) + 1) / (2 * int(d * 50) + 1), "valid")
        n = len(voice) // 882  # 50 steps a second
        level = lambda x: np.sqrt(smooth((band(x, 300, 5000)[: n * 882].reshape(n, 882) ** 2).mean(1), 0.1)) + 1e-6
        a, b = level(voice), level(self.mix.mean(1))
        gain = np.where(a > 0.12 * np.percentile(a, 90), np.minimum(1, a / b * 10 ** (-clear / 20)), 1)
        gain = smooth(np.min([np.roll(gain, k) for k in range(-6, 7)], 0), 0.12)  # already down when the word starts, then eases back
        self.mix *= np.interp(np.arange(len(voice)) / 882, np.arange(n) + 0.5, gain)[:, None]

    def ride(self, clear=15, most=6, carve=6, gap=1.2, early=.35, late=.9):
        """Film-style ride: one gentle dip per spoken phrase, never per word. Returns gain(sound): the sound under the voice.
        Down at most `most` dB across the whole sound and `carve` dB more only around 1-4 kHz, where speech is understood.
        Pauses shorter than `gap` s stay down; it starts down `early` s before the phrase and comes back over `late` s after."""
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"public/{self.reel}/vo.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        voice = np.zeros(len(self.mix)); v = np.frombuffer(raw, np.float32)[: len(voice)]; voice[: len(v)] = v
        n, step = len(voice) // 882, lambda s_: max(1, int(s_ * 50))  # 50 steps a second
        box = lambda x, d: np.convolve(np.pad(x, step(d), mode="edge"), np.ones(2 * step(d) + 1) / (2 * step(d) + 1), "valid")
        level = lambda x: np.sqrt(box((band(x, 300, 5000)[: n * 882].reshape(n, 882) ** 2).mean(1), .1)) + 1e-6
        a, b = level(voice), level(self.mix.mean(1)); on = a > .12 * np.percentile(a, 90)
        idx = np.flatnonzero(on); talk = np.zeros(n, bool)
        for i, j in zip(idx[:-1], idx[1:]):
            talk[i] = True
            if j - i <= step(gap): talk[i:j] = True
        if len(idx): talk[idx[-1]] = True
        need = np.zeros(n); k = 0  # dB each phrase needs, from its typical loudness, not word by word
        while k < n:
            if not talk[k]: k += 1; continue
            e = k
            while e < n and talk[e]: e += 1
            w = on[k:e] | (e - k < 3); need[k:e] = min(0, np.median(20 * np.log10(a[k:e][w] / b[k:e][w])) - clear); k = e
        ahead = np.min([np.roll(need, -j) for j in range(step(early + late * .3) + 1)], 0)  # already down when the phrase starts
        need = box(np.min([np.roll(ahead, j) for j in range(step(late * .4) + 1)], 0), late * .3)  # holds briefly, then eases back up
        broad = np.maximum(need, -most); pres = np.maximum(need - broad, -carve)
        t_ = np.arange(len(voice)) / 882; g = lambda d: 10 ** (np.interp(t_, np.arange(n) + .5, d) / 20)
        gb, gp = g(broad)[:, None], g(pres)[:, None]
        def apply(x):
            f = np.fft.rfftfreq(len(x), 1 / SR); m = np.clip(np.minimum(np.log2(np.maximum(f, 1) / 600), np.log2(7000 / np.maximum(f, 1))), 0, 1)  # flat 1.2-3.5 kHz, gone by 600 Hz and 7 kHz
            mid = np.stack([np.fft.irfft(np.fft.rfft(x[:, c]) * m, len(x)) for c in range(x.shape[1])], 1)
            return (x + mid * (gp - 1)) * gb
        return apply

    def save(self):
        assert np.isfinite(self.mix).all() and np.abs(self.mix).max() > 0.1
        out = (np.tanh(self.mix) * 32767).astype("<i2")[: int(self.total * SR)]
        with wave.open(f"public/{self.reel}/sfx.wav", "wb") as f:
            f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(out.tobytes())
        print(f"{self.reel}/sfx.wav {self.total:.1f}s, peak {np.abs(self.mix).max():.2f}")
