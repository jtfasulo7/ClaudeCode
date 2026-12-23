# ClaudeCode

Every project built with Claude Code, sorted by what it is. This file is the index: find a project here, then open its folder.

## websites/

| Folder | What it is | Live at | Run locally | How it deploys |
|---|---|---|---|---|
| `jtfasulo-website` | Personal brand site | [jtfasulo.com](https://www.jtfasulo.com) | `npm run dev` | Push this repo. Built by the root `vercel.json` |
| `sybago-website` | Sybago agency site | [sybago.ai](https://sybago.ai) | See its `CLAUDE.md` | Own repo: push from inside the folder |
| `max-concrete` | Client: Max Concrete, GA | [maxconcreteco.com](https://maxconcreteco.com) | `npm run dev` | Push this repo |
| `montara-forge` | Client: Montara Forge, UT | [montaraforge.com](https://www.montaraforge.com) | `npm run dev` | Push this repo |
| `jmartin-construction` | Client: JMartin Construction, MT | [jmartinconstructions.com](https://jmartinconstructions.com) | `node local-dev.js` | Own repo: push from inside the folder |
| `peps-by-dave` | Client: Peps by Dave | [pepsbydave.com](https://www.pepsbydave.com) | Open `index.html` | Not linked to GitHub. See its README |
| `regent-goods` | Regent Goods wholesale site | Vercel project `regent-goods` | `npm run dev` | Push this repo |
| `concrete-lp-template` | Reusable concrete/paving landing page | – | `npm run dev` | Template. Read its README first |
| `review-request` | One-page Google review request | – | Open `index.html` | – |

## videos/

| Folder | What it is | Run |
|---|---|---|
| `b-137` | Horror short in a paper-diorama style. Stopped 2026-12-19, no film made. The stills were deleted but can be re-rendered | `node render-still.mjs <hand\|creature\|face>` |
| `dave-modules` | Peps by Dave training and onboarding videos | `npm start` |
| `explainer-reels` | Narrated 3D reels. Drawn in code: how a bottle cap is molded; how river water becomes tap water. Made in Blender: the night of the Chernobyl disaster; the Dyatlov Pass mystery; how two football plays work; the Trojan Horse; Cretaceous part 1 (a time traveller stranded among pterosaurs). Painted wooden toys, drawn in code: every lie makes you taller | `npm run render` |
| `dave-vsl-edit` | Edit of Dave's Loom walkthrough | `npm start` |
| `sybago-ads` | Sybago video ad | `npm run studio` |
| `sybago-gifs` | Feature clips. Renders into `websites/sybago-website/media/` | `npm run preview` |

## tools/

| Folder | What it is | Run |
|---|---|---|
| `instagram-dashboard` | Instagram analytics dashboard | `npm start`, then localhost:3000 |
| `lead-gen-agent` | Finds, checks and scores business leads | See its `CLAUDE.md` |
| `nfl-edge` | NFL betting analysis. Own repo | `/nfl-edge DAL @ PHI` |
| `jarvis` | Voice assistant: say "Hey Jarvis" and Claude Code acts on the PC and talks back | `tools\jarvis\start.bat` |
| `shopify-agent` | Shopify store automation. Product data is in `ledmask.json` | `npm start` |

## guides/

| Folder | What it is | Run |
|---|---|---|
| `pdf-guide` | "Build $10k Websites With Claude Code" PDF | `npm run render` |
| `shell-tube-exchanger` | Interactive 3D heat exchanger lesson | Open `dist/shell-tube-exchanger.html` |

## reference/

Design screenshots and notes that don't belong to one project.

## Keep these at the top level

- `api/`, `lib/`, `vercel.json`, `package.json`: the newsletter, forms and build for jtfasulo.com. Vercel looks for them here.
- `scripts/`, `.mcp.json`, `.env*`, `client_secret_*.json`: local Google and tool logins. Never commit them.
- `.claude/`, `.agents/`: Claude Code skills and settings. Many `.claude/skills` entries link into `.agents/`.
