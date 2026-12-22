# 1. Why your phone races to 80% and then crawls (draft 1, 2026-12-21)

## Openings (JT picks one)
- **A (my pick):** "Your phone hits 80% in about half an hour. The last 20 takes almost as long again. Your charger isn't broken."
- **B:** "Plug your phone in at 5%. Twenty minutes later it's at 50. Then it starts to crawl. Why?"
- **C:** "That last 20% on your phone is slow on purpose."

## Body (about 170 words, ~55 s with the opening)
Inside is a lithium-ion battery: two layers with a thin wall between them. Charging pushes lithium ions across that wall and packs them into tiny gaps in graphite on the other side.

When the gaps are empty, the charger can push hard. Lots of current. Fast.

But every ion packed in raises the battery's voltage. And near the top, it hits a limit. Push past it, and the ions stop slotting in. They pile up on the surface as metal. That's lithium plating, and it makes a battery unsafe.

So the charger changes jobs. It holds the voltage steady and lets the current fall, little by little. Like filling a glass: fast at first, slow near the top so nothing spills.

Your phone calls it full when the flow has dropped to a trickle. A faster charger mostly speeds up the first part, not the last.

And that last part, sitting near full, is what wears your battery out. That's why your phone can pause at 80 overnight.

So... do you charge yours to 100?

## Picture plan (code engine)
Frame 0: a phone face-up on a nightstand, cable in, the number already climbing. Cut open into the cell: layered sheets, ions as glowing beads crossing the separator into graphite gaps. A pressure/voltage "level" shown as the beads crowding (no gauges or text). At the limit, beads clump on the surface as grey metal. The glass-filling picture: the same beads pouring into a glass, the stream thinning near the brim. End back on the nightstand, number frozen at 80.

## Sources
- Constant current then constant voltage, fast to ~70%, full when current drops to ~3%, more current barely shortens the last stage, high voltage stresses the cell, overcharge plates metallic lithium: [Battery University BU-409](https://www.batteryuniversity.com/article/bu-409-charging-lithium-ion/)
- iPhone holds at 80% overnight (Optimized Battery Charging): Apple Support, "About Optimized Battery Charging" (to link before posting)
- "About half an hour to 80%" is typical of fast charging, not a measured number: say "about" or drop it.
