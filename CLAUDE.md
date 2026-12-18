# icon-pop — CLAUDE.md

> **Project canon.** Read this first; `AGENTS.md` beside it only points back here.
> Scaffolded 2026-12-18 by `New-Project.ps1`. Every `TBD` below is a placeholder written on
> purpose — it is wrong until you replace it, so it can never be mistaken for a fact.

## What this is

Turns a still icon into a looping animated GIF, mainly for Discord server icons (they animate on hover or when the server is open, at Boost Level 1). Three ways in: `pop.py` (Pillow CLI), `web/index.html` (in-browser maker, nothing uploaded, served on GitHub Pages) and `AGENT.md` (what an AI follows when someone pastes the copy-paste prompt). Public repo: TerraByte-Dev/icon-pop. Done = repo public, Pages live, t8.dev resource handed to the site owner, posts approved by Tate.

## Where it sits

- **Room:** `02-activeDevelopment/` — pre-ship. Its row in the portfolio index reads `building`.
- **Graduation:** it moves to `06-library/` exactly once, when it ships something real, via
  `04-utilities/Graduate.ps1 -Name icon-pop`. Nothing moves back.
- **Next action is not in this file.** Keep it wherever you already track next-actions — an
  issue tracker, a `BLIP.md`, a TODO at the top of the code. A second hand-kept next-action
  field would be a second source of truth, and the stale one is the one someone reads.

## How to run it

```
pip install pillow
python pop.py icon.png --effect all     # one GIF per effect
python tests/test_pop.py                # checks frame 0 == clean icon, GIFs loop
python -m http.server 8931               # then open http://127.0.0.1:8931/web/
```

## Layout

| Path | Holds |
|------|-------|
| `docs/` | design notes and decisions; `docs/assets/` holds README art and its manifest |
| `pop.py` | the engine: six effects, frame 0 always the untouched icon, shared palette per GIF |
| `web/` | browser maker; `web/vendor/gifenc.esm.js` is gifenc 1.0.3 (MIT), vendored |
| `AGENT.md` | instructions the copy-paste prompt points an AI at; keep the raw URL stable |
| `tests/` | `test_pop.py` |
| `BLIP.md` | *(optional)* per-project state — status, horizon, task queue, session log. Written by the RADAR tool if you use it; delete this row if you don't. |

Add a row per top-level folder as they appear. A layout table nobody can trust is worse than none.

## Decisions

Append-only. One line each: what was decided, and the fact that would have to change to undo it.

- 2026-12-18 — born via `New-Project.ps1`. Git repo and first commit exist before any code does.
- 2026-12-18 — GIF only, no animated WebP: Discord server icons animate from GIF. Undo if Discord accepts animated WebP there.
- 2026-12-18 — Frame 0 of every effect equals the clean icon (tested): Discord shows frame 1 when the icon is idle.
- 2026-12-18 — Accent amber `#FFB020` (bright `#FFE3A0`, ink `#7A5300`): new hue, unused by other house READMEs.

## Conventions

- **A remote before the second commit.** A repo that lives only on this disk is not backed up.
- Track the program and the checks that prove it works; ignore its inputs and outputs.
  **Tests are never gitignored.** Full rules: `03-resources/project-git-hygiene.md` in the
  portfolio.
- Every excluded path in `.gitignore` carries a comment saying what it holds and how to
  regenerate it.
- Close a session clean: `git status --porcelain -uall` returns nothing, and it is pushed.
