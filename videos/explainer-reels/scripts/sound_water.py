"""Sound for the Water reel. Run after voice.mjs."""
from synth import *

track = Track("water")
at, put, total = track.at, track.put, track.total


def bubbles(a, b, n, gain, lo=350, hi=1500):
    for _ in range(n):
        put(bubble(rng.uniform(lo, hi)), rng.uniform(a, b), gain * rng.uniform(0.3, 1), rng.uniform(-0.7, 0.7))


def pour(a, b, gain):
    """Tap into a glass: hiss of the stream, plus bubbles whose note rises as the glass fills."""
    d = b - a
    put(swell(noise(d, 900, 6500) + 0.6 * noise(d, 300, 900), 0.08, 0.2), a, gain)
    for k in np.arange(0, d, 0.028):
        put(bubble(rng.uniform(0.75, 1.3) * (480 + 700 * k / d), 0.07), a + k, gain * rng.uniform(0.25, 0.8), rng.uniform(-0.3, 0.3))


def water(a, b, gain, lo=90, hi=900):
    d = b - a
    x = t(d)
    put(swell(noise(d, lo, hi)[: len(x)] * (1 + 0.35 * np.sin(2 * np.pi * 0.9 * x) + 0.2 * np.sin(2 * np.pi * 2.3 * x + 1)), 0.35, 0.45), a, gain)


x = t(total + 0.5)
drone = sum(np.sin(2 * np.pi * f * x + p) for f, p in ((49, 0), (49.4, 1), (73.5, 2), (98.3, 3)))
put(drone * (0.75 + 0.25 * np.sin(x * 0.7)) * np.minimum(1, x * 3) * np.minimum(1, (total - x).clip(0) * 2), 0, 0.045)

# Glass, then under the river
pour(0, 1.75, 0.2)
put(whoosh(1.1, 90, 1300), at("river") - 0.6, 0.34)
water(1.6, 5.2, 0.17, 60, 480)
bubbles(1.8, 5.0, 26, 0.08, 180, 700)
put(whoosh(0.8, 200, 1500), at("living") - 0.2, 0.2)
put(whoosh(1.1, 150, 1800), at("so") - 0.1, 0.22)
water(5.2, 14.0, 0.15, 120, 1300)
# Bars, rake and debris
put(clunk(58, 0.9), at("bars"), 0.3)
for i in range(11):
    put(tap(rng.uniform(240, 520), 0.14), at("sticks") - 0.5 + i * 0.13, rng.uniform(0.08, 0.2), rng.uniform(-0.6, 0.6))
for i in range(26):
    put(clunk(rng.uniform(150, 190), 0.08), 9.6 + i * 0.16, 0.035, 0.3)
put(whoosh(0.9, 250, 3200), at("through") - 0.45, 0.34)
water(13.8, 17.0, 0.1, 50, 260)
# Chemical feed, mixer, sticking
bubbles(at("plant") - 0.2, at("chemical"), 26, 0.16, 500, 1300)
x = t(2.4)
put(swell(noise(2.4, 70, 420)[: len(x)] * (1 + 0.6 * np.sin(2 * np.pi * 4.4 * x)), 0.2, 0.5), at("plant") - 0.4, 0.2)
put(whoosh(0.8, 150, 1600), at("chemical") - 0.3, 0.24)
for i in range(34):
    put(tap(rng.uniform(900, 1900), 0.06), at("dirt") + rng.uniform(0, 1.0), rng.uniform(0.03, 0.09), rng.uniform(-0.7, 0.7))
# Paddles
put(whoosh(0.9, 100, 1100), at("slow") - 0.45, 0.24)
water(20.0, 25.2, 0.15, 60, 420)
for i in range(6):
    x = t(0.7)
    put(np.sin(2 * np.pi * (92 + 9 * np.sin(x * 9)) * x) * np.sin(np.pi * x / 0.7) ** 2 + 0.25 * noise(0.7, 300, 900)[: len(x)] * np.sin(np.pi * x / 0.7) ** 3, 20.4 + i * 0.83, 0.06, (-0.3, 0.3)[i % 2])
for i in range(22):
    put(tap(rng.uniform(500, 1000), 0.07), at("clump") + rng.uniform(0, 0.9), rng.uniform(0.03, 0.08), rng.uniform(-0.6, 0.6))
# Settling, then over the weir
x = t(1.6)
put(np.sin(2 * np.pi * (150 * x - 33 * x * x)) * np.sin(np.pi * x / 1.6) ** 2, at("sink") - 0.2, 0.13)
for i in range(30):
    put(tap(rng.uniform(110, 230), 0.16), at("drops") - 0.3 + rng.uniform(0, 1.1), rng.uniform(0.03, 0.1), rng.uniform(-0.6, 0.6))
put(whoosh(0.8, 200, 1800), at("clear") - 0.2, 0.2)
water(28.5, 31.8, 0.2, 500, 5200)
bubbles(28.6, 31.2, 60, 0.07, 600, 1900)
# Filter
put(whoosh(0.8, 150, 1500), at("next") - 0.3, 0.24)
bubbles(32.3, 37.5, 90, 0.08, 500, 1500)
for w, f in (("coal", 150), ("sand", 260), ("gravel", 90)):
    put(clunk(f, 0.35), at(w), 0.2)
    put(noise(0.35, 1500, 7000) * np.exp(-t(0.35) * 14), at(w), 0.1)
put(whoosh(0.9, 200, 2200), at("every") - 0.2, 0.24)
for i in range(22):
    put(tap(rng.uniform(1000, 2300), 0.05), at("grain") + rng.uniform(0, 1.7), rng.uniform(0.03, 0.08), rng.uniform(-0.6, 0.6))
for i in range(5):
    put(whoosh(0.35, 400, 1400), at("some") + 0.1 + i * 0.26, 0.07, (-0.5, 0.5)[i % 2])
# Chlorine against germs, then the viruses
put(whoosh(0.8, 150, 1500), at("dose") - 0.5, 0.2)
x = t(1.2)
put(swell(noise(1.2, 2500, 9000), 0.05, 0.6), at("dose") - 0.1, 0.11)
for i in range(9):
    s = at("finishes") - 0.05 + i * 0.1
    put(noise(0.4, 1800, 8000) * np.exp(-t(0.4) * 12), s, 0.09, rng.uniform(-0.5, 0.5))
    put(bubble(rng.uniform(240, 420), 0.14), s + 0.1, 0.16, rng.uniform(-0.5, 0.5))
put(whoosh(1.0, 80, 900), at("law") - 0.3, 0.28)
for i in range(230):
    put(bubble(rng.uniform(700, 2300), 0.05), at("viruses") + rng.beta(2.2, 2) * 1.15, rng.uniform(0.02, 0.075), rng.uniform(-0.8, 0.8))
put(clunk(52, 1.0), at("killed"), 0.3)
# Inside the pipe
put(whoosh(0.9, 100, 2200), at("stays") - 0.4, 0.32)
water(48.1, 51.3, 0.22, 70, 700)
# Pump: motor hum, blade beat, surge
x = t(3.2)
put(swell(sum(np.sin(2 * np.pi * f * x) / k for k, f in enumerate((59, 118, 177, 412), 1)) * (1 + 0.2 * np.sin(2 * np.pi * 12.3 * x)), 0.5, 0.8), 50.9, 0.17)
put(clunk(50, 0.8), at("giant"), 0.34)
water(51.0, 54.0, 0.2, 200, 2200)
x = t(1.5)
put(np.sin(2 * np.pi * (70 * x + 55 * x * x)) * np.sin(np.pi * x / 1.5) ** 2, at("push"), 0.11)
put(whoosh(1.2, 120, 1500), at("up") - 0.1, 0.26)
# Gravity: everything drops
put(clunk(40, 1.3), at("gravity"), 0.42)
x = t(1.9)
put(np.sin(2 * np.pi * (92 * x - 17 * x * x)) * np.sin(np.pi * x / 1.9) ** 2, at("weight"), 0.17)
put(whoosh(1.3, 100, 1600), at("pushes") - 0.6, 0.32)
water(57.0, 59.9, 0.17, 120, 1300)
put(whoosh(0.7, 200, 1800), at("walls") - 0.5, 0.2)
put(whoosh(0.7, 200, 2000), at("out") - 0.45, 0.18)
put(tap(1300, 0.12), at("out") - 0.2, 0.18)
pour(at("out") + 0.25, at("ready") + 0.35, 0.26)
for i in range(4):
    put(bubble(900 + i * 130, 0.12), at("ready") + 0.5 + i * 0.22, 0.13 / (i + 1))
track.duck()
track.save()
