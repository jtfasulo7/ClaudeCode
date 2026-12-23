# Explainer reels

**New Blender film?** Start with [VISUAL-DIRECTION.md](VISUAL-DIRECTION.md): choose the style and write `reels/<name>/STYLE-LOCK.md` before building anything.

Vertical, narrated 3D films. Newer ones (`chernobyl`) are made in Blender, see [Blender films](#blender-films). The first two are drawn in code (Remotion + three.js). `Mold` shows how a plastic bottle cap is made. `Water` follows water from a river to a kitchen tap, and is the one to copy: it runs on the newer, more detailed engine in `src/engine`.

| Step | Command |
|---|---|
| 1. Write the script, `*key*` words marked | `reels/<name>/script.txt` |
| 2. Record the voice and get the time of every word | `node scripts/voice.mjs <name>` |
| 3. Build the sound effects on those times | `npm run sound` (Water) or `npm run sound:mold` |
| 4. Look at real frames | `node scripts/strip.mjs Water out/a.jpg 0 20 15` (from second 0 to 20, every 15th frame) |
| 5. Render `out/water.mp4` (1080p) and `out/water-4k.mp4` | `npm run render`, or `node scripts/render.mjs Mold` |

Scenes read their timing from `words.json` through `at(words, 'word')`, so a new recording re-times the pictures. If a word a scene needs disappears from the script, the render stops and names it.

The voice uses the ElevenLabs key in `tools/instagram-dashboard/.env`, or `ELEVENLABS_API_KEY`. 

A final `Water` render takes well over an hour on JT's laptop. It saves in parts, so after a crash run it again with `RESUME=1`. Footage and captions render separately, and each part is checked for blank frames.

To change only captions or sound effects, run `node scripts/render.mjs Water text`. It reuses the saved footage in `out/water-parts`, so don't delete that folder. A new voice recording changes the timing and needs a full render.

The water video delivered on 2026-12-19 still has the older step labels and corner note. The code now draws captions only, so the next full render will drop them.

| Reusable | What it does |
|---|---|
| `src/engine/Stage.tsx` | Camera, light, contact shadows, glow, motion blur |
| `src/engine/surfaces.ts` | Concrete, steel, wood, soil and other materials, all generated in code |
| `src/engine/kit.ts` | Bolts, flanges, pipes, railings, stones, and `bake` for physics |
| `src/engine/fluid.ts` | Pools and flowing water |
| `src/timing.ts`, `src/Caption.tsx`, `scripts/synth.py` | Word timing, captions, sound effects |

`Water.tsx`, `src/water/`, `Mold.tsx`, `sound_water.py` and `sound_mold.py` each belong to one reel.

## Blender films

At most 90 seconds, and the finished 1080p video is always under 100 MB (both build scripts enforce it). Every part is its own file in `out/<name>/stems`: `footage.mp4` (no text), `captions.mov`, `voice.wav`, `effects.wav`, `music.wav`.

| Step | Command |
|---|---|
| 1. Record the voice (default: Harrison, through Higgsfield), then get the word times | `py -3.13 scripts/align.py <name> <audio file> [speed]` |
| 2. Sound clips listed in `reels/<name>/fx.json` | `node scripts/fx.mjs <name>` |
| 3. Scenes in `blender/*.py` (helpers in `kit.py`), edit list in `blender/shots.py` (`shots_<name>.py` for later films) | |
| 4. Quick stills of a shot, or several shots on one sheet | `REEL=<name> bash blender/test.sh <shot> "[1, 30, -1]"`, `REEL=<name> bash blender/tests.sh 'shot [5,60]' 'shot2 [10]'` |
| 5. Full-size footage for the shots listed in `out/<name>/queue.txt` | `node scripts/film.mjs <name>` |
| 6. Place the sounds in `reels/<name>/cues.py`, then build the film | `node scripts/assemble.mjs <name>` |

To change only text or sound, delete that one file from `stems` and run step 6 again. To redo a shot, delete its pictures from `out/<name>/film` and queue it again. Only one Blender can be open at a time: two run this 16 GB laptop out of memory.

Saved looks to copy: `reels/everyday/STYLE-LOCK.md` (explainers) and `reels/story/STYLE-LOCK.md` (story films with the realistic cast).

The style rules are in the `explainer-reel` skill (`~/.claude/skills/explainer-reel`).
