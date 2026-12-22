# Why @speedy_devv's reels look more precise than ours

Studied 2026-12-21, for study only. Reels: touchscreen `DeW3kuNM2v5` (1080x1920, 60 fps), keyboard `DeZ-ddqMWFE`, laptop battery `DecOLvTsuFH`, wireless charger `DeuP1IBs3po`, trackpad `De1g_WXsVJC` (the last four are 720p, 30 fps). The account is inferred from the topics: the files on disk carry no owner field. Frames, contact sheets and scripts are in the scratchpad folder `speedy-study/`. Ours: `out/water.mp4`, `out/mold.mp4` and the voice-b contact sheet (no Voice mp4 exists yet).

## The numbers (measured below the caption band, both at 720x1280)

| | Crisp-edge pixels | Contrast (sd) | Change per frame | Hard cuts per min |
|---|---|---|---|---|
| touchscreen | 7.9% | 46 | 1.7 | 16 |
| battery | 8.2% | 65 | 2.1 | about 40 (flashes inflate this) |
| charger | 8.9% | 62 | 1.4 | 19 |
| keyboard | 5.2% | 54 | 0.8 | 15 |
| **our Water** | **4.7%** | **37** | **10.7** | **7.5** |
| our Mold | 3.9% | 36 | 1.8 | 3 |

What the table says: he has about 1.7x our sharp edges and 1.5x our contrast, his picture moves 5-10x less per frame, and he cuts about twice as often. Mold scores high on fine noise but low on crisp edges. Our "detail" is surface noise, his is drawn edges. That is the gap in one line.

## 1. Geometry and modelling

- **What he does.** The detail comes from many small, thin parts at a scale far below the frame, not from high polycount. Touchscreen t=1.5: dozens of hairline field arcs, a row of RGB subpixels, the sensor pads, the glass layer lines. Touchscreen t=41: a grid of about 150 diamond cells, each with arcs and a number. Charger t=20-29: a copper coil with 30+ turns, a PCB with traces, screw bosses. Battery t=10: thousands of instanced particles in a cell cross-section. Big objects are simple, beveled hard shapes (pen, phone, MagSafe puck), and the detail sits on top of them.
- **What we do.** A few large smooth primitives fill the frame. Voice-b: a sphere-deformed head, a torus ear, cylinder neck, box torso, capsule "bones". It reads as clay. Water does better (rocks from `lump()`), but most of the frame is large soft shapes.
- **Change.** Each scene needs one dense array of small, real parts. `copies()`/`put()` in `kit.ts` already instance meshes, so use them for hundreds of tiny elements: coil turns, cilia, cells, pixels, threads. In `Voice.tsx` the head (`headGeo`) should be a small silhouette in the wide shot only. The film should live in a magnified cross-section of the ear canal, drum, ossicles and cochlea: lathe and `sweep()` profiles with bevels, and a few hundred hair cells as instances.

## 2. Materials and texture

- **What he does.** Each surface tells you what it is at a glance. Touchscreen t=9: a pen barrel in clear glass (transmission) with a blue ink core inside. Touchscreen t=55: fingertip ridges, a fingerprint in the normal map, catching the light. Touchscreen t=66: the glove has a knit normal map plus fuzz specks. There is brushed copper, matte phone plastic and a glossy screen. Battery t=2.5: a plate cracks along Voronoi lines that glow, with dust.
- **What we do.** `surfaces.ts` `M` gives flat colours plus `fbm` bump. Voice skin is a flat `MeshPhysicalMaterial` with sheen. There are no normal maps with structure (knit, ridges, brushing).
- **Change.** Add pattern normal maps to `surfaces.ts` built on `surf()`: `knit()`, `ridges()` (fingerprint whorl), `brushed()` (anisotropic lines), `pcb()`. Add a `glass` entry to `M`: `transmission: 1, thickness, ior 1.5, roughness 0.05`. Our `AO` pass already skips transmission, which is good.

## 3. Lighting and rendering

- **What he does.** A charcoal background (#0f1012), never a black void, carrying a faint 1 px grid and drifting dust specks (touchscreen t=1.5, crop). A soft vignette. Gold additive lines carry the glow, and the bloom is tight. Opening shots use shallow depth of field with bokeh balls (battery t=0.5). The grade is cool and neutral, with one gold accent.
- **What we do.** `Stage.tsx` `boot()` has an ACES tone map, GTAO and light bloom (0.22), with `scene.background` set to the fog colour. There is no DOF, vignette, grid or dust.
- **Change.** In `Stage.tsx`: add `BokehPass` behind `Shot.focus`/`Shot.aperture` for macro shots, and a last ShaderPass for the vignette and a gentle shoulder. Add a `backdrop()` helper (a gradient sphere with a faint grid texture plus about 200 `Points` of dust) that reels add to their scene.

## 4. Camera

- **What he does.** The camera mostly sits still or pushes in slowly with a long lens, and the content moves. Many shots are flat side cutaways (charger t=2-13, touchscreen t=1.5, battery t=10) that read like technical drawings. A new idea gets a **cut or a fast punch-in**, not a fly-through. Touchscreen t=15.3-16.5: about a 0.3 s zoom into the screen with blur on "Under".
- **What we do.** We fly between ideas (the "one continuous world" rule). Water t=25 is a full-frame motion-blur smear. Water's change per frame of 10.7 means the whole picture is always sliding, which reads as soft and imprecise.
- **Change.** In the `curve()` keys of `water/*.ts` and `Voice.tsx`: camera drift no more than about 2% of the frame per second, and a FOV of 14-20° for cutaways (`Shot.fov`). Keep fly-throughs for one or two hero moves per reel. Add a `punch` option to `Stage` (0.25 s, log-distance zoom plus radial blur) for scale changes.

## 5. Motion of objects

- **What he does.** Two to four small things move at once. Lines draw on, staggered (touchscreen t=26-27: arcs grow one by one, then "CHARGE" pops on the word). A scan line sweeps (t=27.2), numbers tick (t=40), the gloved hand breathes (t=15). Little overshoot.
- **What we do.** Large objects move a lot. Draw-on exists (`stream().show()` in `Voice.tsx`) but only for fat tubes.
- **Change.** Add `kit.ts` `lines(paths, mat)` built on `Line2`/`LineMaterial` (1.5-3 px, additive gold) with a per-line `drawRange` reveal and a stagger argument, plus `arcs(from, to, n)` for field lines. Hairline glow lines are the cheapest detail in his whole toolkit.

## 6. Layering

- **What he does.** There are three layers on every frame: (1) the lit 3D object; (2) a flat diagram layer on top, with leader lines and small caps labels (GLASS, WIRES, CROSSING), numeric readouts, a legend ("electricity, inside copper / magnetic field") and "Magnified illustration" in 9 px type; (3) the caption. In three of the five reels (keyboard, battery, charger) a 2D mascot sits in the bottom third. **The top reel, touchscreen at 13.5M views, has no mascot.**
- **What we do.** Only the 3D layer and the caption. Our "captions are the only text" rule removes his layer 2 entirely, and that layer is a large share of why his frames look precise.
- **Change.** Have `Stage` expose `toScreen(p: V3)` (project with the frame's camera), so a Remotion SVG layer can draw leader lines, ticks, brackets and readouts pinned to 3D points. **JT needs to decide this:** keep captions-only and use lines, brackets and dots with no words, or allow small labels. Ask JT; it is not in my brief to change it.

## 7. Transitions

- **What he does.** Hard cuts on the word; punch-ins (touchscreen t=16); match cuts from object to cutaway (charger t=1 → t=2, the puck becomes its section); flash-cuts to UI. No crossfades.
- **What we do.** Long camera flights; 8 cuts in 64 s.
- **Change.** In `timing.ts`, allow a `cut` key in the shot list that `Stage.expose()` already handles (`cut = px > 1200`). Use match cuts between an exterior and a section of the same part.

## 8. Pacing

- **What he does.** 15-19 hard cuts a minute (trackpad is the outlier at 5). The median shot is about 1-1.5 s, and something new appears on almost every caption phrase.
- **What we do.** 7.5 a minute. Voice-b holds one composition for 6-8 s at a time (sheet rows 1, 4 and 6).
- **Change.** A new rule in the shot list: at most 3 s per composition, and every phrase gets a new cut, a new layer, or a part that appears.

## 9. Shots that are not three.js

- **Real photos:** Ken Kocienda's portrait and book cover (keyboard t≈62-69), a patent drawing (t≈70).
- **2D UI recreations** with sharp text and no perspective: the iOS lock screen and calls (touchscreen t=15, 80), most of the keyboard reel, macOS Battery Settings (battery t=70), Instagram DMs at the ends. Most likely HTML/CSS. Easy for us.
- **The mascot** is a 2D cut-out with a pose library.
- **Battery t≈60-66** (a desk with plants) and **t≈40-45** (a thermal-camera look) look flat and painted, so possibly 2D or AI stills. Not proven: 1 fps shows no parallax.
- Nothing looked like Blender or stock footage. The lit object shots fit three.js.

Hard for us: the mascot (needs drawn art) and stacked glass refraction. Everything else here fits the engine.

## Top 8 changes, ranked by visual payoff per hour

1. **Glowing hairline line art** (`kit.ts` `lines()` + `arcs()`, staggered draw-on, additive gold). About 3 h. Biggest jump in crisp-edge density.
2. **Calm the camera**: long lens, small drift, cut instead of fly (`curve()` keys, `Shot.fov` 14-20). About 1 h. Fixes our 10.7 vs his 1-2 change per frame.
3. **Backdrop**: charcoal plus faint grid, dust and vignette (`backdrop()` + a grade pass in `Stage.tsx`). About 1.5 h.
4. **One dense instanced array per scene** (`copies()`/`put()` with hundreds of tiny real parts) and magnified cutaways instead of whole clay objects. 2 h per scene. Voice needs it most.
5. **Pace**: at most 3 s per composition, plus a `punch` zoom transition. About 2 h.
6. **`toScreen()` + SVG overlay layer** for leader lines, brackets and readouts (words only if JT allows). About 3 h.
7. **Pattern normal maps** (`knit`, `ridges`, `brushed`, `pcb` in `surfaces.ts`) and a `glass` material. About 3 h.
8. **DOF (`BokehPass`) on macro and opening shots.** About 1.5 h.

Also: render at 60 fps (touchscreen is 60) if render time allows; it makes thin lines look steadier in motion.
