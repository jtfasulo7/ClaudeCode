# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Where everything is

Projects are sorted into `websites/`, `videos/`, `tools/`, `guides/` and `reference/`. The index below lists each one, where it is live, and how to run and deploy it.

@README.md

## Keeping it organized

- Put each new project in the matching category folder, never at the top level. Use lowercase names with hyphens.
- When a project is added, moved or removed, update its row in `README.md` in the same commit.
- Project details (setup, environment variables, architecture) go in that project's own README. Read it before changing the project.
- Put temporary screenshots and logs in the scratchpad, not in this repo.
- `max-concrete`, `montara-forge` and `regent-goods` have their folder path saved in Vercel (Root Directory). Moving one means updating that setting before pushing.

## Git workflow

All work is version-controlled and pushed to GitHub (https://github.com/jtfasulo7/ClaudeCode).

- Commit after every meaningful change (new feature, bug fix, refactor)
- Use clear, concise commit messages focused on *why*, not just *what*
- Push to `origin/master` after each commit so there is always a recoverable remote state
- Always co-author commits with: `Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>`
- `sybago-website`, `jmartin-construction` and `nfl-edge` are separate repos. Commit and push from inside their folders.

## Project notes

### Personal Brand Website
Live at [jtfasulo.com](https://jtfasulo.com).
- All necessary site structure, config, and content details are in `websites/jtfasulo-website/website.json` — reference this file before making any changes to the site.

### Instagram Analytics Dashboard
- Runs on localhost:3000 (confirm port if needed before starting)
- Do not attempt to redeploy or rebuild from scratch — the project already exists locally

### Montara Forge
- `npm run build` must pass with zero warnings before pushing.

### Shell-and-Tube Heat Exchanger
- Test: `node --test model.test.mjs`
- Build: `node build.mjs --no-voice` (needs the `visualize` skill in `~/.claude/skills/visualize`)
- Edit `model.mjs`, `scene.mjs` and `evidence.json`, not `dist/`.

## GENERAL RULES
- Upon the creation of new projects, automatically create a GitHub repository. Proceed to auto push to GitHub every time a change is made
- If a project already has a repository, auto push upon each change
