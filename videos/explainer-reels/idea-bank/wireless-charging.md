# Queued: how a wireless phone charger works (Everyday series)

Asked for by JT on 2026-12-22: start it the moment the first Bluetooth draft is done.

Style: daylight look, like the phone-number reel (`src/Phone.tsx`). Black mannequin for any human, detailed main objects (charger pad cut open, copper coil, ferrite, phone coil), new sets.
Next steps: source every fact, write several openings and a script for JT to pick from, then build.

## Facts and sources (checked 2026-12-22)
- Two coils a few millimeters apart. Alternating current in the pad makes a changing magnetic field, which induces a voltage in the phone's coil. WPC "How Qi Works": https://www.wirelesspowerconsortium.com/knowledge-base/magnetic-induction/how-qi-works/
- Classic Qi pads run at 87-205 kHz (Qi2 magnetic: 360 kHz), so "more than a hundred thousand times a second" is fair for typical pads. The phone turns AC into DC. Source for this and the next four: https://www.mikroe.com/blog/how-wireless-charging-works
- Empty pad: weak checks. When something lands it powers up for about 65 ms; no answer, it shuts off.
- The phone answers by switching a small load across its own coil, which the pad feels in its coil. While charging it reports "more/less" about every 250 ms.
- Coins and keys can get hot in the field. The pad compares power sent with power the phone reports, and stops if too much is missing.
- Wall test, Pixel 4, 2020 (OneZero, Eric Ravenscraft): about 47% more energy than a cable, about 80% more when slightly misaligned. One phone, one test: say so. Also https://www.androidauthority.com/tech-news-93-1146680/
- Faraday's ring, August 1831, the first transformer: https://www.rigb.org/explore-science/explore/collection/michael-faradays-ring-coil-apparatus

## Openings (JT picks one)
1. "Your phone is talking to its charger right now. About four times a second."
2. "No electricity ever leaves this charger. So how is your phone filling up?"
3. "Put a coin on this charger, and it could burn you. Put your phone on it, and nothing happens."

## Script draft 1 (after opening 1; waiting for JT)
Cut the pad open, and there's no plug. Just a flat coil of copper wire. Your phone has one too, right behind the glass. The two never touch.

Power runs through the bottom coil, flipping direction more than a hundred thousand times a second. That makes a magnetic field that keeps flipping too. And when a changing magnetic field passes through a coil of wire, it pushes electricity around it. Michael Faraday proved that in 1831, with two coils and an iron ring.

But here's the strange part. The pad has no idea what you put on it. So it sends out a short pulse, and waits. If nothing answers, it shuts off.

Your phone answers by tugging on the magnetic field. The pad feels the tug. More power. Less power. Stop, I'm full.

It's also how the pad spots your keys. If it sends more power than your phone says it got, something else is taking it. So it cuts off.

The catch is waste. In one test, a wireless pad used about 47 percent more energy than a cable. Set the phone down slightly crooked, and it was 80.

So tonight, line it up. Then leave them to talk.
