# The sheriff film, part 1. Porch (seated: the game, the blue sky, the boom; then behind him: the glide, the impact) > drive > dashcam > bodycam > rim > aerial. Times are film seconds.
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
def radio(when): part("radio", 2.0, .35, when, .35, .2, .1)   # the click of a key-up before each radio line
CUT = 105.0
# 1 porch, seated: crickets and the game on his little radio; the sky goes blue and a sonic boom rolls over (it is still up there)
bed("crickets", 0, 31, .22, .4, 1.5); bed("game", 0, 23, .1, .2, 1.5)
hit("whoosh", 4.6, .3, .3); hit("blast_far", 5.6, .45, .2, fade=1.6); hit("rattle", 5.8, .35, .1)
# 2 behind him: it glides down, a long low roar crossing left to right; it drops behind the ridge (15.3) and the impact arrives later, much bigger
part("riser2", 0, 7.5, 8.0, .35, -.2, fade=.4); part("wind", 0, 7.0, 8.5, .25, -.1, fade=1.0)
hit("blast_far", 16.6, 1.6, -.4, fade=2.5); hit("blast_far", 16.75, 1.0, -.2, fade=3.0); hit("rattle", 16.8, .8, .1); hit("glass", 17.0, .35, .3)
bed("core", 16.6, 23.0, .12, .2, 2.0)  # the ground keeps rumbling
for t in (10.3, 17.7, 27.5, 32.7): radio(t)
# 3 drive: gravel steps, the door opens, (cut to the nose) it shuts, engine start
part("steps", 4.0, 2.6, 23.2, .45); part("door", 0, .9, 25.1, .7); part("door", 0, .9, 26.9, .8)
part("start", 3.2, 4.6, 27.4, .8, fade=.6)
# 4 dashcam: road and engine, the glow ahead, slowing to a stop
bed("road", 31.0, 48.5, .3, .6, 1.2); part("off", 0, 4.5, 47.8, .5, fade=1.0)
bed("fire", 42.0, 52.0, .25, 4, .3)
# 5 bodycam: beep, walking, fire all around; then the walk up the burnt track to the crest
hit("beep", 52.15, .6); bed("fire", 52.0, 88.0, .4, .2, 1.0); part("steps", 10.0, 18.0, 52.6, .3, fade=1.0); part("steps", 4.0, 6.0, 72.0, .35, fade=.5)
bed("wind", 52.0, CUT, .18, 1.0, .5)
# 6 rim: the hum from the crater; a far roar after Ruiz's line
bed("core", 78.0, 92.0, .3, 1.5, 2.0); hit("roar", 87.3, .9, .6, fade=1.0)
# 7 aerial: the scale of it
music("drone", 31.0, 78.0, .12, 3, 2); music("score_rise", 74.0, 89.0, .22, 3, 1.0)
music("epic", 88.6, 98.0, .45, .3, 1.5); music("horns", 95.4, CUT, .5, .3, .2)
for tr in (fx, score):  # hard cut to black, then silence under the end card
    tr.mix[int(CUT * SR):] = 0
hit("roar", 105.4, .55, .6, fade=1.2)  # one far, low sound from the city over the black
