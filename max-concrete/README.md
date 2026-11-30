# Max Concrete — Lead-Gen Landing Page

Client: **Max Concrete LLC** (owner Max Aguirre) · Georgia · Meta ad traffic.
**Live:** https://maxconcreteco.com · Vercel project `max-concrete` (auto-deploys on push to master).

Same format as **Montara Forge** (`../montara-forge/`) and **P&R** (`../sybago-website/pnr/`):
the same sections in the same order, the same 4–5 step form, the same thank-you logic. It's
a static port like P&R (no build step), styled like Montara (dark, Big Shoulders Display +
Barlow, hatch rule, corner-bracket form card), recolored to Max's orange and grey.

## Run it

```bash
cd max-concrete
cp .env.example .env.local   # paste the GHL inbound-webhook URL
npm run dev                  # http://localhost:3100  (no npm install needed; Node 18+)
```

`local-dev.js` is only for local dev (deliberately NOT named server.js — Vercel would detect that as a Node app and deploy only it, 404ing every page). It serves the pages with clean URLs and runs
`api/submit-lead.js` with a Vercel-style req/res shim. On Vercel the same file runs as a
serverless function. `vercel.json` pins the framework to "Other" (`"framework": null`). Set `GHL_WEBHOOK_URL` in Vercel's env vars and keep the root directory
as `max-concrete`, with the Build/Install overrides **off** (the repo-root `vercel.json`
belongs to another project).

## Page order

Header (wordmark + tap-to-call) → Hero + form → Trust strip → Recent Work →
How It Works → Service Area → Concrete Season CTA → Footer → mobile sticky bar (after the
form is scrolled past).

**Reviews:** not built (no reviews yet). Montara puts them right after Recent Work. Real,
attributable reviews only.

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

- **Fonts are self-hosted** in `fonts/` (latin-subset woff2: Big Shoulders Display 800,
  Barlow 400/500/600/700), with the three above-the-fold files preloaded. Google Fonts was
  render-blocking and cost ~2.6 s of render delay on mobile. The display font uses
  `font-display: block` on purpose: swapping from a wide fallback to the condensed face would
  reflow the headline and push the form down. Don't re-add the Google Fonts `<link>`.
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

## Still to fill in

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
- **Logo**: none supplied. Until then the header uses the "MC" badge + "MAX CONCRETE" wordmark.
- ~~Domain~~ — live at https://maxconcreteco.com (GoDaddy DNS → Vercel)

## Claims on the page (confirmed by JT on 2026-11-29)

Licensed & Insured in Georgia · 2 years in business · 6-person crew. Do **not** add
"Financing Available" or "Bonded" unless Max confirms them.
