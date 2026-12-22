# Caption and frame layout for 1080x1920 reels (research, 2026-12-21)

## What the apps cover
| Platform | Top | Bottom | Sides | Source |
|---|---|---|---|---|
| Instagram/Facebook Reels (Meta) | 14% (269 px) | 35% (672 px) | 6% (65 px) | facebook.com/business/ads-guide (Reels overlay) |
| TikTok (ad template, third-party) | 240 px | 660 px | 120 px; buttons on the right from y 840 | short.now/tools/tiktok-safe-zone (not verified on TikTok's own pages) |
| YouTube Shorts (third-party report of YouTube Help) | 288 px | 538-672 px | 48 left, 192-232 right from y ~710 | bubiproductions.com/insights/social-media-safe-zones |

Safe on all three: x 65-888, y 288-1248.

## Evidence on caption position
- Kurzhals et al., CHI 2017 (eye tracking, landscape video): captions placed next to the action got more looks at the picture and shorter eye jumps than fixed bottom captions. Moderate evidence.
- Creator guides disagree (lower-middle, 35-55%, upper third) and show no data. No measured short-form retention study found.
- So: keep captions near the top where they clear every app bar, and put the thing being explained just below them.

## Our layout
- Captions y 300-440 (x 90-870).
- Subject y 480-1180, slightly left of centre.
- Labels y 480-1200, x 80-860, at least 40 px from the caption band. The engine enforces this (`LABEL_ZONE` in Stage.tsx).
- Empty: y 0-288 (background only), y 1250-1920, x > 888 below y 700.
- Test worth running: captions at y 345 vs just under the subject (~y 1150), A/B on our own posts.
