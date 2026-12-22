# The sheriff film, part 1. Porch from behind (boom on frame 0, the glide, the impact) > drive > dashcam > bodycam > out of the trees and up the slope > rim > aerial. Times are film seconds.
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
def radio(when): part("radio", 2.0, .35, when, .35, .2, .1)   # the click of a key-up before each radio line
CUT = 97.1
# 1 porch, behind him: sonic boom and flash on frame 0, the house rattles; a roar grows as it falls; one quiet second after the flash, then the impact, bigger
part("blast_far", .4, .95, 0, 1.3, .1, fade=.75); part("blast_far", .4, 5.0, 0, .3, .1, fade=2.6); hit("lowhit", 0, .7); part("rattle", 1.45, .9, .05, .55, .1, fade=.6); part("glass", 0, 1.2, .2, .2, .3, fade=.5)
bed("crickets", 2.2, 19.6, .18, 1.5, 1.5)
part("riser2", 7.2, 2.3, 2.2, .4, -.2, fade=.25); part("wind", 0, 2.8, 2.0, .25, -.1, fade=.6)
part("blast_far", 0, 1.7, 5.3, 1.7, -.4, fade=1.2); part("blast_far", 1.0, 4.8, 6.3, .3, -.3, fade=2.5); part("blast_far", 0, 1.5, 5.55, 1.0, -.2, fade=1.1); hit("lowhit", 5.4, .8); hit("rattle", 5.6, .8, .1); hit("glass", 5.8, .35, .3)
bed("core", 5.4, 11.6, .12, .2, 2.0)  # the ground keeps rumbling
for t in (6.4, 16.1, 21.3): radio(t)
# 2 drive: gravel steps, the door opens, (cut to the nose) it shuts, engine start
part("steps", 4.0, 2.6, 11.8, .45); part("door", 0, .9, 13.7, .7); part("door", 0, .9, 15.5, .8)
part("start", 3.2, 4.6, 16.0, .8, fade=.6)
# 3 dashcam: road and engine, the glow ahead, slowing to a stop
bed("road", 19.6, 37.1, .3, .6, 1.2); part("off", 0, 4.5, 36.4, .5, fade=1.0)
bed("fire", 30.6, 40.6, .28, 4, .3)
# 4 bodycam: beep, walking, fire all around
hit("beep", 40.75, .6); bed("fire", 40.6, 80.1, .4, .2, 1.0); part("steps", 10.0, 17.0, 41.2, .3, fade=1.0)
bed("wind", 40.6, CUT, .18, 1.0, .5)
# 5 out of the trees: four men on burnt ground, the hum from over the crest getting nearer
part("steps", 4.0, 6.0, 60.7, .42, -.15, fade=.5); part("steps", 11.0, 6.0, 60.95, .3, .2, fade=.5); part("steps", 4.0, 3.4, 66.6, .35, fade=.5)
# 6 rim: the hum from the crater; a far roar after Ruiz's line
bed("core", 62.5, 84.1, .2, 6.0, 2.0); hit("roar", 79.4, .9, .6, fade=1.0)
# 7 aerial: the scale of it
music("drone", 19.6, 66.6, .15, 3, 2); music("score_rise", 62.0, 81.1, .15, 4, 1.0)
music("epic", 80.7, 90.1, .38, .3, 1.5); music("horns", 87.5, CUT, .4, .3, .2)
for tr in (fx, score):  # hard cut to black, then silence under the end card
    tr.mix[int(CUT * SR):] = 0
hit("roar", 97.5, .55, .6, fade=1.2)  # one far, low sound from the city over the black
