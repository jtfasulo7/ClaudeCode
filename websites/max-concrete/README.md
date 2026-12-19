# Max Concrete — Lead-Gen Landing Page

Client: **Max Concrete LLC** (owner Max Aguirre) · Georgia · Meta ad traffic.
**Live:** https://maxconcreteco.com · Vercel project `max-concrete` (auto-deploys on push to master).

It uses the same **funnel** as Montara Forge (`../montara-forge/`) and P&R
(`../sybago-website/pnr/`): the same section order, the same 4–5 step form and the same
thank-you logic. It's a static page like P&R, with no build step. It has **its own visual
identity** on purpose: Max had seen the Montara site, and the first version looked like a copy
of it (redesigned 2026-11-29).

### Brand system (don't drift back toward Montara)

- **Colors:** light concrete greys (`--paper` #f1efeb), charcoal (`--ink` #1c1d20) and safety
  orange (`--or` #f26b1d). On light backgrounds orange is a **fill** with charcoal text on top.
  Orange **text** only goes on charcoal, because it's too low-contrast on light grey. The accent
  on headlines is a heavy orange underline (`.mark`).
- **Type:** Archivo variable (`fonts/archivo-var.woff2`). Headlines are wide and heavy (`.dx`:
  `font-stretch:118%`, weight 800). Body text is normal width.
- **Shapes:** hard edges (radius 3–4px), 2px charcoal borders and solid offset shadows, with no
  blur and no glow.
- **Logo (Max's own, added 2026-11-29):** the mixer-truck emblem plus the live "MAX CONCRETE"
  wordmark sit in the header, and the full lockup with its tagline ("they can do it, but we do it
  better") sits on a white tile in the charcoal footer. Files are in `images/brand/`. The original
  had a solid white background; it was cut out by flood-filling the exterior white plus enclosed
  white gaps over 600px, so small white details like the wheel hubs stay. The full lockup's black
  lettering needs a light background. The favicon and iPhone icon are the emblem on white.
- **Signature pieces:** the charcoal slab behind the form on desktop, the charcoal trust band,
  photos with caption plates below them, numbered orange squares on a dashed line, city chips
  and the full-bleed orange schedule band.
- **Avoid (these are Montara's look):** a dark/black page, gold, condensed display type, a
  hatch rule, corner-bracket cards, circular monograms, ghost letters, and Montara's
  headlines ("Three steps. Zero runaround.", "Local crew. Local schedule.").

## Run it

```bash
cd websites/max-concrete
cp .env.example .env.local   # paste the GHL inbound-webhook URL
npm run dev                  # http://localhost:3100  (no npm install needed; Node 18+)
```

`local-dev.js` is only for local dev (deliberately NOT named server.js — Vercel would detect that as a Node app and deploy only it, 404ing every page). It serves the pages with clean URLs and runs
`api/submit-lead.js` with a Vercel-style req/res shim. On Vercel the same file runs as a
serverless function. `vercel.json` pins the framework to "Other" (`"framework": null`). Set `GHL_WEBHOOK_URL` in Vercel's env vars and keep the root directory
as `max-concrete`, with the Build/Install overrides **off** (the repo-root `vercel.json`
belongs to another project).

## Page order

Header (logo + tap-to-call) → Hero + form → Trust band → Recent Work → How It Works →
Service Area → "Get on the schedule" orange CTA band → Footer → mobile sticky bar (after the
form is scrolled past).

**Reviews:** not built (no reviews yet). When they exist, they go right after Recent Work.
Real, attributable reviews only.

**Testing without real leads:** ads are live, so never test by submitting the form on the
real site. In Playwright, route `https://maxconcreteco.com/**` to the local files, fulfill
`/api/submit-lead` with a fake `{ok:true,captured:true}`, and abort `facebook.(com|net)` so
test visits don't send events to the live pixel.

### Recent Work photos

Live since 2026-11-29: 3 of the 7 photos Max sent (IMG_0018 large troweled slab, IMG_0029
pool deck, IMG_0061 broom-finish sidewalk). All of them are **fresh pours**, because Max had no
cured or finished shots. That is why the section says "photographed on the job". The other four
were duplicates, cluttered, or a dark wet surface.

- Edits were a crop to the 3:4 tile, a light contrast/exposure tweak, and stripping all
  metadata (iPhone photos carry the GPS location of the job site). **No AI edits**: generated
  or "cleaned-up" job photos misrepresent the work.
- Files are `images/jobs/job-N-400.webp` and `-720.webp`, wired up with srcset.
- **To swap or add photos:** when Max has cured residential driveway or patio shots, replace
  these. iPhone HEIC files need `heic-convert` (Node), because ffmpeg only decodes the first
  512px tile of the grid. Then crop to 3:4, export WebP at 400 and 720 wide with
  `-map_metadata -1`, and update the src, srcset, alt and caption on each `<li>`. The desktop
  row sizes itself to 3–5 photos; phones stack them.

Real job photos only, never stock.

## Performance notes (second pass, 2026-11-29)

- **Fonts are self-hosted.** A single preloaded variable file, `fonts/archivo-var.woff2`
  (latin subset, ~88 KB), covers every weight and width. Google Fonts was render-blocking and
  cost ~2.6 s of render delay on mobile. The font uses `font-display: block` on purpose:
  swapping from a fallback to the wide display cut would reflow the headline and push the form
  down. Don't re-add the Google Fonts `<link>`.
- `vercel.json` caches `/fonts/*` for a year (immutable) and `/images/*` for a week. If you
  ever *replace* a font file, rename it.
- **The page is indexable** (`index, follow`, canonical, sitemap, LocalBusiness JSON-LD).
  Unlike P&R, which is `noindex` so it can't outrank P&R's own site, this domain is Max's only
  web presence. Privacy and terms stay `noindex`.
- Link previews: `images/og.png` (1200×630) and `images/apple-touch-icon.png`.
- Lighthouse on *this* PC is skewed by a Disqo market-research tracker
  (`desktop_inpage_script.js`, `disqometer.com`) that the machine injects into every page. Run
  it with `--blocked-url-patterns=*inpage_script* --blocked-url-patterns=*disqometer*`.

## Form → GoHighLevel

1. Project: Driveway Replacement, New Driveway, Patio, Sidewalk / Walkway, Pool Deck,
   Front Porch, Garage Apron, Slab. (Crack repair, leveling and resurfacing are left out
   at Max's request.)
2. New or replacement? (skipped for the two driveway options; their answer is implied)
3. Timeline
4. Location: 18 Metro Atlanta city tiles + "Other / Not Listed" (free-text city/ZIP)
5. Contact: first/last name, mobile, optional email, **required** SMS-consent checkbox, honeypot

On submit the page POSTs to `/api/submit-lead`, which validates the lead and forwards
**flat JSON** to `GHL_WEBHOOK_URL` (a GHL Workflow with an *Inbound Webhook* trigger), the
same as P&R. Keys: `first_name, last_name, full_name, phone (E.164), email, project_type,
new_or_replacement, timeline, location, in_service_area, estimate_summary, sms_consent,
consent_text, lead_channel, fbclid, utm_*, referrer, landing_path, first_seen, source,
submitted_at`.

- Webhook unset or failing → still answers 200 with `captured:false` and logs the full
  lead. The page then shows "Let's get you on the phone" with Max's number instead of
  promising a callback.
- Option VALUES in `index.html` must match `LABELS` in `api/submit-lead.js`. The consent
  text appears in both (`CONSENT_HTML` / `CONSENT_TEXT`).

In GHL: create the Workflow → Inbound Webhook trigger → paste the URL into `.env.local`
(and later Vercel) → submit one test lead so GHL captures the sample → map the fields in a
Create/Update Contact action → then add the owner-notification SMS.

## Review page — `/review` → GHL (added 2026-11-30)

`review.html` + `api/submit-review.js` work like Montara Forge's `/review`. This is the
link Max texts customers after a job. It's linked from the footer and set to `noindex`.

- It does **not** use the lead webhook, because a webhook can't attach a note to an
  existing contact. It calls the **GHL API**:
  1. `POST /contacts/upsert` by phone, so a past customer's review lands on their
     existing contact rather than a duplicate. It sends no tags or source, because
     upsert would overwrite them.
  2. `POST /contacts/{id}/notes`: the review as a note
     ("WEBSITE REVIEW — ★★★★☆ (4/5)…", Eastern time).
  3. `POST /contacts/{id}/tags`: `website-review`, `review-N-star`, plus
     `review-ok-to-share` if the box was ticked. This is best effort, since the note
     already holds everything. Tags go through this endpoint so they're added to the
     existing ones instead of replacing them.
- **Needs** two Vercel env vars (Production): `GHL_API_TOKEN` (a Private Integration
  token from Max's sub-account, with scopes contacts.write + contacts.readonly) and
  `GHL_LOCATION_ID`. Until both are set, every submit answers 502 `not_stored` and the
  page shows "didn't go through — call or text Max". It never shows a fake thank-you.
- To see all reviews in GHL, use a Smart List filtered on tag `website-review`. The
  review text is in each contact's Notes. Nothing is published to the site automatically.

## Still to fill in

- **Review page GHL access**: `GHL_API_TOKEN` + `GHL_LOCATION_ID` for Max's sub-account
  (see "Review page" above)

- ~~GHL inbound webhook URL~~ — set in Vercel (Production), workflow "Website Lead – maxconcreteco.com"
- **Better job photos**: cured residential driveways and patios, to replace the fresh-pour shots
- ~~Meta Pixel~~: installed 2026-11-29, pixel **2386750015472280** ("Max Concrete – Website").
  The base code and PageView are in `<head>`, with the noscript fallback right after
  `<body>`. **Lead** fires when the form is completed (whether or not GHL captured it) and
  **Contact** fires on any `[data-call]` tap. Not on the privacy/terms pages.
- **Meta domain verification**: add the `facebook-domain-verification` meta tag to `<head>`
  once JT sends the content value, then click Verify in Business Settings → Domains.
- **Microsoft Clarity**: not installed (P&R and Montara each have their own project).
- **Business street address**: the onboarding form only gave the LLC name, so
  privacy/terms just say "Georgia".
- ~~Logo~~: Max's logo installed 2026-11-29 (see Brand system).
- ~~Domain~~ — live at https://maxconcreteco.com (GoDaddy DNS → Vercel)

## Claims on the page (confirmed by JT on 2026-11-29)

Licensed & Insured in Georgia · 30 years' experience · 6-person crew. Do **not** add
"Financing Available" or "Bonded" unless Max confirms them.

On 2026-11-29 JT changed "2 Years in Business" to "30 Years' Experience". The LLC itself is 2
years old, so keep the wording about *experience* and never write "30 years in business".
