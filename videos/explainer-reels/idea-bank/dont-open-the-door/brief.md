# Don't Open the Door (working title) — brief

Fictional, Part 1 (ends on "Follow for part 2"). JT chose it on 2026-12-20, to be made with the code-drawn engine (Remotion + three.js), NOT Blender, as a test of what that engine can do. Must render in 8 hours or less (it will: this engine renders in minutes).

## Beats (JT)
1. A cabin in the middle of nowhere in a blizzard. Only the living room light is on.
2. A man alone in the living room watching football.
3. A knock at the front door. His wife's voice: "Honey, are you in there? Please come let me in, I'm cold."
4. He looks at the door, startled: he thought his wife was in bed.
5. He gets up, hurries down the hallway to the bedroom, cracks the door open: his wife is fast asleep in bed. His heart sinks; panic.
6. He tiptoes into the spare room (his office) and takes his gun from a holster clipped under the desk.
7. He moves slowly back down the hallway to the living room, gun raised.
8. He approaches the door. The voice again: "Honey, please."
9. Tension rises; his finger moves onto the trigger as he nears the door.
10. Cut to black: "Follow for part 2."

The voice every time: pleading and scared, soft and intimate. It must sound like her (the same voice as the sleeping wife if she ever speaks).

## Rules carried over
No NFL logos (made-up game, orange and navy, "Denver" in the commentary if wanted). No gore. Check the clip in motion before sending it to JT.

## Narration (JT, 2026-12-20)
Told in the SECOND PERSON: the viewer is the man. The wife's voice is inside the fourth wall: heard in the scene, through the door, speaking to the man (only the narrator speaks to the viewer). Examples from JT: "You hear a knock at the door. It's your wife's voice, but you thought she was asleep." "You crack open the door to see that your wife is asleep, exactly as you thought she was." "You go to your office to grab your gun." Narrator: Harrison (default). The wife's lines are a separate voice.

## Look (JT, 2026-12-20)
Simple 3D cartoon (rounded, low-detail, soft-lit, claymation-like), made in the code engine (src/door/).

## Draft script v1 (not yet approved)
It's late. The storm hasn't let up in hours, and the nearest neighbor is miles away. Your wife went to bed early. You stayed up for the game.
Then you hear a knock at the front door.
WIFE: "Honey? Are you in there? Please come let me in. I'm cold."
It's your wife's voice. You'd know it anywhere. But you thought she was asleep.
You get up without a sound and go down the hall to the bedroom. You crack open the door.
She's there. Asleep, exactly as you thought she was. You can hear her breathing.
So who's at the door?
You go to your office. The gun is still clipped under the desk, right where you keep it.
You walk back down the hall, slowly. The TV is still talking to nobody.
You raise the gun at the door.
WIFE: "Honey... please."
Your finger finds the trigger.
[cut to black: Follow for part 2]

## Build notes
- 2026-12-20 first cabin still (src/door/cabin.ts, src/Door.tsx): cozy and readable, but the snow is too light to read as a blizzard: needs far more flakes, wind streaks, gusts of blown snow, snow on the camera, and the trees less like grey cones. Parked to finish Cretaceous part 2 first (JT).

## Script v2: story bible applied (2026-12-20, for JT's approval)
Changes from v1, each for a logic or tension reason:
- Hook: the impossible fact lands in the first 4 s.
- The phone with no signal is planted early, so "why not call the police?" is answered before anyone asks.
- The voice gives a plausible reason to be outside ("I went out for firewood, the door locked behind me"), which makes the mimic smarter and scarier. A woodpile by the door is planted in shot 1.
- He doesn't wake his wife, and the narration says why.
- He checks the window: the porch is empty and the snow is smooth, with no footprints. This tries the obvious move, it fails, and things get worse.
- The gun stays exactly as JT wrote it: clipped in a holster under the office desk.
- No sting on the cut to black.

About 95 spoken words, about 52 s.

| t (s) | Picture (shot) | Sound | Words |
|---|---|---|---|
| 0-3.5 | Extreme wide, high: the cabin alone in the blizzard, one warm window, woodpile by the door; slow push | Wind howling, no music | N: "It's past midnight. The roads closed hours ago." |
| 3.5-6.5 | Through the window: him on the couch, back to us, locked off | The TV muffled through the glass | N: "Your phone hasn't had a signal since the storm." (phone on the arm of the couch: NO SERVICE) |
| 6.5-9 | Wide inside, front door screen-LEFT (fixed for the whole film), dark hallway right, TV ahead | TV flicker, commentary, fire | — |
| 9-10.5 | Insert, low: the front door | Three loud knocks; cold light under the door | — |
| 10.5-15 | Medium: he freezes, head turns left; slow creep over the shoulder toward the door | TV dips | WIFE (muffled, distant): "Honey? I went out for firewood and the door locked behind me. Please let me in. I'm cold." |
| 15-18 | Close, half lit; push in on "asleep" | First faint drone | N: "It's your wife's voice. But she went to bed an hour ago." |
| 18-21 | Wide down the hall, he walks away into the dark, silhouetted | Floor creaks, TV fades | N: "You go down the hall." |
| 21-25 | Insert: the hand turns the knob; his view through the crack: she's asleep | Click, creak; all score and TV drop out; only her breathing | N: "She's there. Asleep, exactly where you left her." |
| 25-28 | Close: his face in a sliver of moonlight | Heartbeat starts; a soft knock leads into the next cut | N: "You don't wake her. You don't want it to hear her." |
| 28-32 | Hall window: the porch light, an empty porch, smooth snow | Wind | N: "The porch is empty. And the snow is smooth. No footprints." |
| 32-36 | High corner "watcher" angle into the office; insert from under the desk: the holster unclips | Leather creak, metal click | N: "Your gun is in the office, clipped under the desk." |
| 36-40 | The same hall angle as before, he walks toward us out of the dark, gun low | The TV still cheerful, talking to nobody | N: "You walk back to the door." |
| 40-45 | Low over-the-shoulder, the gun in the bottom third, the door above; insert on the door edge | Wind under the door; no score | WIFE (too close, dry, at the crack): "Honey... please." |
| 45-48 | Extreme close: his finger slides onto the trigger; his eyes (the only tilted shot) | Heartbeat loud, then it stops | N: "Your finger finds the trigger." |
| 48-52 | Black. "Follow for part 2" | 1 s of true silence, then wind | — |

Shot rules: the front door is always screen-left. Never show what's outside (no shadow, hand or eye). He is staged in silhouette and body language; cuts pair his face with the thing he sees.

**Decide BEFORE posting part 1 (the research's open risk):** who is outside and who is in the bed. Options: (a) a mimic is outside and the wife in bed is real; part 2 is about it getting in. (b) The twist: the voice whispers "Don't trust the one in the bed." Which one is his wife? Whatever is chosen must fit the firewood story, the missing footprints and the voice's exact words.

8-hour plan (code engine): sets 2 h (cabin exists; living room, hall, bedroom, office as simple rooms), characters 2.5 h (one man, the wife asleep), voices and sound 1 h, render plus checks 1.5 h, buffer 1 h.
