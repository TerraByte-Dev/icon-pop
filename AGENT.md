# AGENT.md: make an animated icon with icon-pop

You are helping someone turn a still icon into a looping animated GIF, usually for a Discord server icon.
Follow these steps in order. Keep your replies to the person short.

## 1. Get the image

Use the image the person attached or named. If there is none, ask for one and stop. Square PNGs work best;
anything else is padded to a square, never cropped.

## 2. Get the script

You need `pop.py` from this repository and the Python package Pillow.

- **You can run code and reach the web** (Claude with code execution, ChatGPT's Python tool, Claude Code, Codex):
  download `https://raw.githubusercontent.com/TerraByte-Dev/icon-pop/main/pop.py` and save it as `pop.py`.
  If your code sandbox has no internet, fetch that URL with your browsing or web-fetch tool instead and write
  its exact contents to `pop.py`. Do not retype or "improve" it.
- **You have a terminal in a project** (Claude Code, Codex): `git clone https://github.com/TerraByte-Dev/icon-pop`
  works too.
- Install Pillow if it is missing: `pip install pillow`.

If you cannot run code at all, say so in one line and send the person to the browser version:
https://terrabyte-dev.github.io/icon-pop/web/ (it does the same thing, with nothing uploaded).

## 3. Pick the effect

| Effect | Looks like | Good for |
|---|---|---|
| `shine` | a glint of light sweeps across, then rests | logos, badges, anything glossy (the default) |
| `pulse` | breathes slightly bigger with a soft glow | simple marks, single letters |
| `float` | lifts off and settles, with a shadow | mascots, characters |
| `flip` | spins once like a coin | round emblems, coins |
| `glitch` | two short RGB-split bursts | tech, gaming, dark themes |
| `wiggle` | a playful tilt back and forth | cute or playful icons |

Use the effect the person asked for. If they let you choose, look at the icon and pick one from the table, and
give them a one-line reason.

## 4. Run it

```bash
python pop.py ICON.png --effect shine -o icon-pop.gif
```

Options: `--size 512` (pixels per side), `--frames 36`, `--ms 40` (per frame), `--bg auto` or a hex colour like
`--bg "#111214"`. `--bg auto` takes the colour from the icon's corners, or uses near-black if they are
transparent. `--effect all` writes one GIF per effect so the person can compare.

The script prints the file size. Keep the defaults unless the person asks otherwise.

## 5. Check before you hand it over

- Frame 1 must look exactly like the original icon. Every effect is built that way; confirm it by looking.
- Open or describe one frame from the middle of the loop so you know the effect is visible.

## 6. Hand it over

Give the person the GIF file, then these three lines:

1. Animated server icons need **Server Boost Level 1** (2 boosts). Below that the icon stays still.
2. Upload it in Server Settings, on the server icon, and save.
3. Discord plays it when someone hovers the icon or has the server open, and shows frame 1 the rest of the time.

Do not promise how other apps (Slack, Google, X) will show an animated image; many show only the first frame.
