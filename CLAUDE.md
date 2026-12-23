# icon-pop — CLAUDE.md

> **Project canon.** Read this first; `AGENTS.md` beside it only points back here.
> Scaffolded 2026-12-18 by `New-Project.ps1`. Every `TBD` below is a placeholder written on
> purpose — it is wrong until you replace it, so it can never be mistaken for a fact.

## What this is

Turns a still logo into a looping 3D GIF, mainly for Discord server icons (they animate on hover or when the server is open, at Boost Level 1). Three ways in: `AGENT.md` (what an AI follows when someone pastes the copy-paste prompt), `web/index.html` (in-browser maker, nothing uploaded, served on GitHub Pages) and `pop.mjs` (the command the AI runs). Public repo: TerraByte-Dev/icon-pop. Done = repo public, Pages live, t8.dev resource handed to the site owner, posts approved by Tate.

## Where it sits

- **Room:** `02-activeDevelopment/` — pre-ship. Its row in the portfolio index reads `building`.
- **Graduation:** it moves to `06-library/` exactly once, when it ships something real, via
  `04-utilities/Graduate.ps1 -Name icon-pop`. Nothing moves back.
- **Next action is not in this file.** Keep it wherever you already track next-actions — an
  issue tracker, a `BLIP.md`, a TODO at the top of the code. A second hand-kept next-action
  field would be a second source of truth, and the stale one is the one someone reads.

## How to run it

```
node pop.mjs logo.png --try                      # one picture of every look
node pop.mjs logo.png --look globe -o icon.gif   # needs Chrome, Edge or Chromium
npm test
npx http-server -p 8931                          # then open http://127.0.0.1:8931/web/
```

## Layout

| Path | Holds |
|------|-------|
| `docs/` | design notes and decisions; `docs/assets/` holds README art and its manifest |
| `pop.mjs` | the command line: serves `web/render.html` to a headless browser, packs the GIF in Node; no packages |
| `web/` | `engine.js` (logo to 3D shape, renderer, GIF packing), `looks.js` (six looks, colour palettes), the maker page, `gifs/` (examples), `logos/`, `vendor/` (gifenc MIT, Rubik OFL) |
| `AGENT.md` | instructions the copy-paste prompt points an AI at; keep the raw URL stable |
| `tests/` | `pop.test.mjs`; the last test renders a real GIF |
| `BLIP.md` | *(optional)* per-project state — status, horizon, task queue, session log. Written by the RADAR tool if you use it; delete this row if you don't. |

Add a row per top-level folder as they appear. A layout table nobody can trust is worse than none.

## Decisions

Append-only. One line each: what was decided, and the fact that would have to change to undo it.

- 2026-12-18 — born via `New-Project.ps1`. Git repo and first commit exist before any code does.
- 2026-12-18 — GIF only, no animated WebP: Discord server icons animate from GIF. Undo if Discord accepts animated WebP there.
- 2026-12-18 — Frame 0 of every effect equals the clean icon (tested): Discord shows frame 1 when the icon is idle.
- 2026-12-18 — Accent amber `#FFB020` (bright `#FFE3A0`, ink `#7A5300`): new hue, unused by other house READMEs.
- 2026-12-23 — v2 replaces the six flat Pillow effects with a WebGL 3D engine: Tate called the old look slop. Every look must read at 40 px in a rounded square, rest on a finished frame 0, and make one clear move.
- 2026-12-23 — The prompt runs `pop.mjs` in the browser already on the machine, so there is one engine and not a second Python copy of it.

## Conventions

- **A remote before the second commit.** A repo that lives only on this disk is not backed up.
- Track the program and the checks that prove it works; ignore its inputs and outputs.
  **Tests are never gitignored.** Full rules: `03-resources/project-git-hygiene.md` in the
  portfolio.
- Every excluded path in `.gitignore` carries a comment saying what it holds and how to
  regenerate it.
- Close a session clean: `git status --porcelain -uall` returns nothing, and it is pushed.
