"""Sound for the Mold reel. Run after voice.mjs."""
from synth import *

track = Track("mold")
at, put, total = track.at, track.put, track.total

# Room tone, so it is never silent
x = t(total + 0.5)
drone = sum(np.sin(2 * np.pi * f * x + p) for f, p in ((55, 0), (55.4, 1), (82.5, 2), (110.2, 3)))
put(drone * (0.75 + 0.25 * np.sin(x * 0.9)) * np.minimum(1, x * 3) * np.minimum(1, (total - x).clip(0) * 2), 0, 0.05)

put(whoosh(0.9), at("cap") - 0.8, 0.10)
for i, g in enumerate((0.34, 0.16, 0.07)):
    put(tap(620 + 90 * i), at("cap") + i * 0.35, g)
put(whoosh(1.2, 90, 900), at("steel") - 0.35, 0.22)
put(clunk(48, 1.0), at("mold") + 0.1, 0.38)
for i in range(14):
    put(tap(1500, 0.05), at("twenty") - 0.1 + (i / 14) ** 1.8 * 0.95, 0.07)
put(whoosh(0.8), at("so") - 0.1, 0.12, 0.4)
put(clunk(80, 0.4), at("look"), 0.26)
put(whoosh(1.1, 150, 1800), at("look") + 0.1, 0.26)
d = at("shape") - at("forced") + 0.6
x = t(d)
put(band(rng.standard_normal(len(x)), 60, 420) * np.sin(np.pi * x / d) * (1 + 0.5 * np.sin(2 * np.pi * 9 * x)), at("forced") - 0.2, 0.26)
d = at("solid") - at("cold") + 0.7
x = t(d)
put(band(rng.standard_normal(len(x)), 1200, 7000) * np.minimum(1, x * 8) * np.exp(-x * 1.1), at("cold") - 0.05, 0.15)
put(tap(2100, 0.5), at("solid"), 0.1)
put(clunk(62, 0.8), at("opens") - 0.05, 0.42)
put(whoosh(0.7, 120, 1200), at("opens"), 0.18, -0.3)
put(tap(480), at("drops") - 0.02, 0.36)
start, period = at("then") - 0.15, 1.05
n = 0
while start + n * period < total - 0.8:
    soft = 0.55 if start + n * period > at("hundred") - 0.5 else 1
    put(clunk(66, 0.4), start + n * period + 0.2 * period, 0.28 * soft)
    put(clunk(90, 0.3), start + n * period + 0.66 * period, 0.2 * soft)
    put(tap(520), start + n * period + 0.88 * period, 0.22 * soft)
    n += 1
for _ in range(150):
    put(tap(rng.uniform(420, 1000), 0.09), at("hundred") + 0.2 + rng.uniform(0, 1) ** 0.8 * 1.7, rng.uniform(0.03, 0.11), rng.uniform(-0.7, 0.7))

track.save()
