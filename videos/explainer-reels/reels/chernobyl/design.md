# Chernobyl reel: design

**Status:** approved by JT 2026-12-19. On 2026-12-20 JT chose Blender for the whole film, in one overnight pass, and capped it at 90 seconds. Where this page says otherwise (2 and a half minutes, code-drawn shots), that older plan was dropped. The shots as built are in `blender/shots.py`.

**Dramatized:** the jumping fuel caps are a well-known but disputed account; the blue glow comes from witnesses; the floor falling inward is our staging.

## Intent
A vertical film for Reels, about 2 and a half minutes, telling the true story of the night of April 26th, 1986. Viewers follow the operators and, at the same time, see what the operators couldn't: the inside of the core. It is also a trial of where Blender beats code-drawn animation.

**Goals:** dark and eerie; a real sense of scale; the engineering explained from first principles; fair to the operators; every fact sourced.
**Not goals:** a full history, naming or blaming individuals, the politics of the war.
**Failure would be:** gore, real people's likenesses, invented facts, text on screen other than captions, effects louder than the voice.

## Approaches
1. Our code engine only. Proven, but has no people and weak smoke and fire.
2. Blender only. Best smoke and figures, but a new pipeline and slow on this laptop.
3. **Both (JT's pick).** The code engine runs the film. Blender makes figures, smoke and fire, delivered to the engine as models or see-through clips.

## Look
Near-black rooms, one light source at a time. Sickly green-grey control room, deep blue core, then orange fire as the only warm color. Slow creeping camera that only turns violent at the button. People are backs, hands and silhouettes. The time shows only on the control room wall clock.
Sound: low reactor hum, clock ticks, distant pumps, a rising drone, real silence just before the blast, Geiger clicks afterwards. Effects stay under the voice. Narrator: George, slightly slower than the water reel.

## Shots and first choice of tool
| Story beat | Picture | Tool |
|---|---|---|
| Opening | Plant at night, push in to one lit window, a hand over the button, a flash, cut to black | Code; hand from Blender |
| The team | Control room from behind, figures against glowing dials | Code room, Blender figures |
| The test | Steam cut to a turbine, the turbine coasting, pumps feeding the core | Code |
| Delay | City lights stay on, shifts change in a corridor | Code, Blender figures |
| Power collapse | Needles fall, core glow dies | Code |
| Inside the core | Neutrons, rods, xenon smothering them | Code |
| Rods pulled | Looking down on the rod field as it empties | Code |
| Test begins | Calm room, slowing pumps | Code |
| The button | Finger, then rods start down | Blender hand, code rods |
| The flaw | Cutaway: graphite pushes water out, the bottom of the core flares | Code |
| Runaway | Water flashing to steam, channels bursting | Code, with Blender steam if better |
| Explosion | Lid lifts, roof tears open, column of smoke and sparks | Blender |
| Firefighters | Silhouettes on the roof, glowing graphite blocks | Blender smoke and figures |
| The city | Morning in Pripyat, then empty buses, then decay | Code |
| Europe | Plume spreading over a dark map with no writing | Code |
| Today | The arch, the patched hole, drop inside to the ruin, the clock again | Code |

## Constraints
1080x1920 at 30 fps, drawn at 4K and shrunk. Captions on a separate layer, about 18% down. 16 GB laptop with no separate graphics card, so Blender uses Eevee, its fast renderer, with small smoke simulations. Figures are modelled by us, not downloaded. Long renders run alone, in parts that can resume. Estimated final render: 3 hours or more, with a ceiling of one night (8 hours). Running time must stay under 3 minutes; if the voice runs longer, trim the script.

## Order
1. **Test shots:** 5 seconds of the lid lifting and the roof opening, made in code and in Blender, side by side, plus one short control room shot with a Blender figure. JT judges. Blender must stay under about 20 seconds a frame. If it loses or is too slow, code does the blast, and people are shown only as shadows, hands and empty chairs.
2. Voice, then every shot timed to the words.
3. Still frames of each scene for JT to see before the long render.
4. Sound, full render, checks, delivery.
5. Record in memory which tool won for each kind of shot.

## Left to the builder
Exact camera moves, models, materials, sound design, and swapping a shot's tool after the test.

## Facts and sources
| Claim | Source |
|---|---|
| Purpose of the test; 14:00 hold, 23:10 restart; 00:28 collapse to 30 MWt; about 200 MWt; 8 rods against a minimum of 15; button at 01:23:40; lid about 1000 t; second blast 2 to 3 s later; first firefighters 01:28; burning graphite on roofs | [WNA sequence of events](https://world-nuclear.org/information-library/appendices/chernobyl-accident-appendix-1-sequence-of-events), citing IAEA INSAG-1 and INSAG-7 |
| Conditions looked stable until the button; reason for pressing it not established; rod margin not conveniently shown; flaw seen at Ignalina in 1983 | Same page, quoting INSAG-7 |
| Grid controller in Kiev asked for power; delay moved the test off the day shift; xenon made power hard to raise; alarms and signs of rupture within about 9 s of the button | WNA sequence of events |
| Steam lowers power in most other water-cooled reactors | WNA RBMK reactors |
| Wind carried material over Ukraine, Belarus, Russia and parts of Europe; drone strike 14 February 2025 | WNA Chernobyl accident |
| Graphite displacer effect; steam raises power; about 100 times rated power; operators unaware of the effect | [WNA RBMK reactors](https://world-nuclear.org/information-library/appendices/rbmk-reactors) |
| Pripyat 49,000 people, 3 km away, evacuated 27 April; arch moved 2016, finished 2019, 100-year life; about 200 t of material inside; 6 m hole, patched October 2025 | [WNA Chernobyl accident](https://world-nuclear.org/information-library/safety-and-security/safety-of-plants/chernobyl-accident) |
| 134 radiation sickness, 28 dead in three months; more than 6,000 thyroid cancers by 2005 in people exposed as children | [UNSCEAR](https://www.unscear.org/unscear/en/areas-of-work/chernobyl.html) |
| Up to about 4,000 eventual deaths | [WHO, 2005](https://www.who.int/news/item/05-09-2005-chernobyl-the-true-scale-of-the-accident) |
| Arch lost its confinement function, December 2025 | [Euronews quoting the IAEA](https://www.euronews.com/2025/12/08/radiation-shield-protecting-chernobyl-nuclear-power-plant-no-longer-blocks-radiation-iaea-) |

**Careful wording:** WNA says the pumps slowing may also have started the surge, so the script says the reason for the button is debated and doesn't claim the test was harmless. A large share of the thyroid cancers, not all, is linked to radiation. Two more workers died from the blast itself and are not in the 28.
