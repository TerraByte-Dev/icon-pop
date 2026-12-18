<!-- Hero: CRT wordmark. See docs/assets/README.md for the image-gen prompt. -->
<p align="center">
  <img src="docs/assets/icon-pop-wordmark.png" alt="icon-pop" width="680" />
</p>

<p align="center">
  <strong>Make your Discord server icon move.</strong><br/>
  Turn a still icon into a looping animated GIF: in your browser, from the command line, or with one prompt to your AI.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-FFB020.svg"></a>
  <a href="https://terrabyte-dev.github.io/icon-pop/web/"><img alt="Try it in the browser" src="https://img.shields.io/badge/try%20it-in%20the%20browser-FFB020"></a>
  <img alt="Nothing uploaded" src="https://img.shields.io/badge/nothing-uploaded-FFB020">
  <img alt="Python and Pillow" src="https://img.shields.io/badge/Python%20%C2%B7%20Pillow-FFB020">
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#effects">Effects</a> ·
  <a href="#have-your-ai-do-it">Have your AI do it</a> ·
  <a href="#command-line">Command line</a> ·
  <a href="#license">License</a>
</p>

<p align="center">
  <sub>brought to you by</sub><br/>
  <a href="https://github.com/TerraByte-Dev"><img src="docs/assets/terrabyte-logo.png" alt="TerraByte Solutions LLC" width="84" /></a>
</p>

---

Discord plays an animated server icon when someone hovers it or has your server open, and shows its first frame the
rest of the time. That makes the server you're in **the one icon in the list that moves**, which is a better "you
are here" signal than the little white bar. Most servers never set one because making a clean looping GIF is a chore.
icon-pop does it in one step, and **every effect starts and ends on your untouched icon**, so the resting frame
looks exactly like your logo.

> **You need Server Boost Level 1** (2 boosts) for an animated server icon. Below that, Discord keeps the icon still.

## Get started

1. Open the **[browser maker](https://terrabyte-dev.github.io/icon-pop/web/)**.
2. Drop in your icon (square PNG or JPG works best). It stays on your machine; nothing is uploaded.
3. Pick an effect and press **Download GIF**.
4. In Discord, open Server Settings, click the server icon, choose the GIF and save.

<p align="center">
  <img src="docs/assets/maker.png" alt="The icon-pop browser maker with six live effect previews and a Download GIF button" width="100%" />
  <br/><sub><b>The browser maker</b>: live previews of all six effects on your own icon, then one click to a 512 × 512 looping GIF.</sub>
</p>

## Effects

<p align="center">
  <img src="docs/assets/effects.gif" alt="Six effects side by side: shine, pulse, float, flip, glitch, wiggle" width="100%" />
  <br/><sub>Left to right: shine, pulse, float, flip, glitch, wiggle, rendered by <code>pop.py</code>.</sub>
</p>

- **shine** — a glint of light sweeps across, then rests. The default; suits logos and anything glossy.
- **pulse** — breathes slightly bigger with a soft glow. Good for simple marks and single letters.
- **float** — lifts off and settles with a shadow. Mascots and characters.
- **flip** — one coin spin. Round emblems.
- **glitch** — two short RGB-split bursts. Tech and gaming servers.
- **wiggle** — a playful tilt. Cute icons.

Each GIF is 512 × 512, 36 frames at 40 ms (a 1.44 s loop), with one shared palette so colours don't flicker.

## Have your AI do it

Paste this into Claude or ChatGPT with your icon attached. Both need their code tool switched on.

```text
Turn my icon into an animated GIF for my Discord server.

Read https://raw.githubusercontent.com/TerraByte-Dev/icon-pop/main/AGENT.md and follow it exactly. Use the image I attached. Effect: shine (or pick the one that suits my icon best and tell me why).

Give me the GIF to download.
```

[`AGENT.md`](AGENT.md) tells the model where to get the script, which effect fits which kind of icon, how to check
the result and what to tell you about uploading it. It works the same in Claude Code or Codex: point it at your file
instead of attaching one.

## Command line

```bash
pip install pillow
python pop.py icon.png                       # shine -> icon-shine.gif
python pop.py icon.png --effect flip -o out.gif
python pop.py icon.png --effect all          # one GIF per effect, to compare
```

| Option | Default | |
|---|---|---|
| `--effect` | `shine` | `shine`, `pulse`, `float`, `flip`, `glitch`, `wiggle` or `all` |
| `--size` | `512` | pixels per side |
| `--frames` | `36` | frames per loop |
| `--ms` | `40` | milliseconds per frame |
| `--bg` | `auto` | a hex colour, or `auto` to take it from the icon's corners (near-black if they're transparent) |

Non-square images are padded to a square, never cropped.

## How it's built

- `pop.py` — the engine. Each effect is a function of time that returns one frame; frame 0 is always the clean icon.
- `web/index.html` — the same six effects on a canvas, encoded in the page with
  [gifenc](https://github.com/mattdesl/gifenc) (MIT, vendored in `web/vendor/`).
- `AGENT.md` — the instructions the copy-paste prompt points an AI at.
- `tests/test_pop.py` — checks that frame 0 of every effect matches the input and that every GIF loops.
  Run it with `python tests/test_pop.py`.

## License

MIT. See [LICENSE](LICENSE). gifenc keeps its own MIT license in `web/vendor/gifenc-LICENSE.md`.

<p align="center">
  <a href="https://github.com/TerraByte-Dev"><img src="docs/assets/terrabyte-logo.png" alt="TerraByte Solutions LLC" width="64" /></a><br/>
  <sub>An open-source project by <strong>TerraByte Solutions LLC</strong></sub>
</p>
