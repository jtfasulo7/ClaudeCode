# STORY FILM PRESET: the realistic cast

Saved on JT's request, 2026-12-22, the night Asteroid Part 1 was posted: "save this Blender preset ... so that it can be used if I do decide to continue this path". The other blueprint, for explainers, is `reels/everyday/STYLE-LOCK.md`.

**Status: saved, not chosen.** JT decides after seeing how the asteroid film does. Don't start a story film from this file without JT's go.

## Two looks, one cast
Both films use the same people. Only the renderer and the light differ.

| | A. Night realism (Asteroid) | B. Handmade creature film (Cretaceous 1-4) |
|---|---|---|
| Drawn by | **Code engine** (three.js in Remotion). Blender only makes the people and their movement | **Blender** (EEVEE), everything |
| Pictures | 30 a second, smooth | 24 a second, people posed every 2nd one, like stop-motion |
| Feel | Film, then dashcam and bodycam footage | Miniature set, clay skin, cold and drained |
| Target pictures | `look/asteroid-*.jpg` | `look/cretaceous-*.jpg` |
| Full style lock | `reels/sheriff/STYLE-LOCK.md` | `reels/cretaceous/STYLE-LOCK.md` |
| Copy from | `src/sheriff/` | `blender/cretaceous4.py`, `shots_cretaceous4.py`, `jungle.py`, `puppet.py` |

Default for a new story: **A**. JT found Blender's people "glitch and morph" (2026-12-21), and A moves more steadily. Use B when continuing Cretaceous or when JT asks for it. Tell JT which one is being used; both look like "the Blender style" from outside.

## The cast
Rigged masters in `C:/Users/jtfas/BlenderAssets/puppets/` (`P.load('<name>')` in `blender/puppet.py`):

- `man`: the traveller. **Also James and every deputy**, recoloured by `tint`.
- `marcus`, `woman`: the lab team. `james`: an unfinished MakeHuman James, not in any film.
- Creatures: `rex`, `bird` (Quetzalcoatlus). Props: `pack`, `hut`, `log`, `trunk`, `desk`, `machine`.
- Recorded human motion: `BlenderAssets/cmu/`.
- Backup of all of these: `reels/story/cast.zip`. Not in git: the repo is public. To restore, unzip into `BlenderAssets/`.

Tints in A: James tan `#c79a63`; deputies navy `#59657c` and `#4c566a`. `walker()` keeps the face its own colour.

New movement for A: `blender --background --factory-startup --python blender/export_moves.py -- public/sheriff/assets/moves <name>=<clip>:<start s>:<seconds>`, then add the name to `MOVES` in `src/sheriff/look.ts`. Ready now: walk, sit, drink, turn, ready, sneak, search.

## Settings for A (exact)
- 1080x1920, ACES tone mapping, soft shadows, 4x antialiasing. Pass order: scene, contact shadows (`AO`, skips see-through things), bloom, output, `finish`.
- `finish` = lens warp, colour split, saturation, tint, vignette, grain:

| Shot type | barrel | split | sat | vig | grain | bloom (strength, radius, threshold) | exposure | lens |
|---|---|---|---|---|---|---|---|---|
| Film, near the house | .02 | .0008 | .9 | .75 | .035 | .6-.7, .5-.6, .8-.85 | 1.0 | 40-55 |
| Film, burnt hill | .02 | .0008 | .72 | .65 | .035 | .5, .6, .88 | 1.25 | 50 |
| Bodycam | .24 | .0022 | .62 | .75 | .07 | .45, .5, .9 | .9 | 78 |
| Dashcam | .3 | .003 | .55 | .75 | .08 | .45, .5, .92 | .8 | 78 |

- Light: only things you can see in the scene. Warm orange fire against cold electric blue; moonlight is a dim fill.
- Ground, bark, twigs, ferns and rocks are Poly Haven scans (CC0) in `public/sheriff/assets/` (not in git).
- Reusable pieces: `fires`, `officer`, `mover`, `walker`, `sky` in `Sheriff.tsx`; `man`, `walkArms`, `porch`, `cruiser`, `drive` in `house.ts`; `scanned`, `crown`, `flame`, `finish` in `look.ts`. They are private to the film: export or move them when a second film needs them, not before.

## Settings for B
EEVEE with ray tracing and fast GI, AgX "Medium High Contrast", no bloom, no motion blur (`wrap()` in `jungle.py`). `film.json`: fps 24, step 2. Fingerprint shifts between poses come from `J.boil`. One accent colour in the whole film.

## Sound and story (both)
- A has no narrator: characters speak, some over a radio filter (`reels/sheriff/voice.py`). James = Knox, dispatcher = Karen, Ruiz = Dylan. B is narrated.
- Frame 0 is the hit. A sound arrives with its cause, then a quieter gap, then the bigger one.
- Every spoken line is captioned; captions are the only text. Black, then an end card of 1-2 s.
- Epidemic recordings stay out of git. -14 LUFS.
- Read `research/STORY-BIBLE.md` first and write a logic walk-through like the one in `reels/sheriff/script.md`.

## Order of work for A
1. Script and logic walk-through, JT approves. 2. Voice lines, then times. 3. One still per shot, JT approves. 4. A short moving clip of every shot with people. 5. Render shots one at a time: `npx remotion render <Composition> out/<reel>/shots/<shot> --sequence --image-format=png --gl=angle --concurrency=1`. 6. Join, sound and captions: `reels/sheriff/join.py`, `cues.py`, `node scripts/assemble.mjs <reel>`, `node scripts/endcard.mjs`.

## Faults already found: check every time
- **Arms.** The recorded `walk` and `turn` hold the elbows at 90 degrees with cocked wrists. Always use `walkArms()`, then crop in on every hand in every shot.
- **Walk loop hitch.** Use `walker()`, which blends one clean stride, and keeps the lower foot on the ground.
- **Clipping.** Cut instead of showing someone pass through a car door. Check beak to water, feet to ground, hand to object in moving clips.
- **Blind animals.** Write down what each animal can see and hear before animating it.
- **Black boxes** round smoke and flames: contact shadows must skip them (`AO`).
- **Too dark on a phone.** The driveway shot is close to black; light the next one more.
- One Blender at a time, and one 3D render at a time.
