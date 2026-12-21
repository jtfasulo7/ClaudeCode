# Lake Nyos. Night insects are the room tone; they stop when the gas arrives. "No fire. No sound." is true silence.
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
END = 80.6
bed("night", 0, 16.9, .35, .05, .6); bed("fire", 0, 6.8, .14, .05, .4); bed("night", 36.5, 51.6, .2, .4, .3); bed("night", 51.6, 56.3, .3, .2, 1.2)
bed("fire", 53.0, 55.9, .28, .3, .25)                         # the hero fire, then it is gone
bed("bubbles", 16.9, 36.5, .3, .8, .4)                         # inside the lake
part("slide", 0, 4, 27.9, .7, -.3); bed("rain", 29.5, 31.4, .4, .2, .4)
part("geyser", 0, 9, 36.3, 1.0, 0, fade=2.5)
bed("gaswind", 39.1, 60.0, .32, 1.5, 1.8)
part("cow", 0, 3, 57.4, .35, .5, fade=.5)
part("fountain", 0, 6.2, 71.2, .4, 0, fade=.8)
bed("night", 77.3, total, .25, 1.5, .5)                        # evening again; the insects are back
music("drone", 10.8, 60.3, .16, 3, .4); music("drone", 64.1, 77.3, .12, 2, 2)
fx.mix[int(60.3 * SR): int(64.1 * SR)] *= 0                    # true silence under "No fire. No sound."
score.mix[int(60.3 * SR): int(64.1 * SR)] *= 0
