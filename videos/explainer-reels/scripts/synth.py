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

    def save(self):
        assert np.isfinite(self.mix).all() and np.abs(self.mix).max() > 0.1
        out = (np.tanh(self.mix) * 32767).astype("<i2")[: int(self.total * SR)]
        with wave.open(f"public/{self.reel}/sfx.wav", "wb") as f:
            f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(out.tobytes())
        print(f"{self.reel}/sfx.wav {self.total:.1f}s, peak {np.abs(self.mix).max():.2f}")
