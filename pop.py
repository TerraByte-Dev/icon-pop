#!/usr/bin/env python3
"""icon-pop: turn a still icon into a looping animated GIF.

Made for Discord server icons, which play their animation when someone hovers
the icon or has the server open, and sit on the first frame the rest of the
time. So frame 0 is always your untouched icon.

    python pop.py icon.png                      # shine, 512x512 -> icon-pop.gif
    python pop.py icon.png --effect pulse -o out.gif
    python pop.py icon.png --effect all         # one GIF per effect, to compare

Needs only Pillow (pip install pillow).
"""
from __future__ import annotations

import argparse
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

EFFECTS = ("shine", "pulse", "float", "flip", "glitch", "wiggle")


# ---------------------------------------------------------------- helpers

def ease(x: float) -> float:
    """Smoothstep 0..1."""
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def parse_hex(value: str) -> tuple[int, int, int]:
    v = value.lstrip("#")
    if len(v) == 3:
        v = "".join(c * 2 for c in v)
    return tuple(int(v[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def auto_background(img: Image.Image) -> tuple[int, int, int]:
    """Use the icon's own corner colour if the corners are opaque, else near-black."""
    w, h = img.size
    corners = [img.getpixel(p) for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))]
    if all(c[3] > 250 for c in corners):
        return tuple(sum(c[i] for c in corners) // 4 for i in range(3))  # type: ignore[return-value]
    return (17, 18, 20)


def load_icon(path: Path, size: int) -> Image.Image:
    img = Image.open(path).convert("RGBA")
    # Square it without cropping: pad the short side with transparency.
    side = max(img.size)
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    square.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    return square.resize((size, size), Image.LANCZOS)


def place(canvas: Image.Image, layer: Image.Image, scale: float = 1.0,
          dx: float = 0.0, dy: float = 0.0, angle: float = 0.0, sx: float = 1.0) -> None:
    """Paste layer centred on canvas with scale, offset, rotation and x-squash."""
    size = canvas.width
    w = max(1, round(layer.width * scale * sx))
    h = max(1, round(layer.height * scale))
    piece = layer.resize((w, h), Image.LANCZOS)
    if angle:
        piece = piece.rotate(angle, resample=Image.BICUBIC, expand=True)
    x = round((size - piece.width) / 2 + dx * size)
    y = round((size - piece.height) / 2 + dy * size)
    layer_full = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    layer_full.paste(piece, (x, y))
    canvas.alpha_composite(layer_full)


def base(size: int, bg: tuple[int, int, int]) -> Image.Image:
    return Image.new("RGBA", (size, size), bg + (255,))


# ---------------------------------------------------------------- effects
# Each takes (icon, t in [0,1), bg) and returns one RGBA frame. t=0 is the clean icon.

def fx_shine(icon, t, bg):
    frame = base(icon.width, bg)
    frame.alpha_composite(icon)
    p = ease((t - 0.12) / 0.55)            # sweep runs for ~55% of the loop, rest is still
    if 0 < p < 1:
        s = icon.width
        band = Image.new("L", (s * 3, s * 3), 0)
        d = ImageDraw.Draw(band)
        cx = int(s * 3 * p)
        d.rectangle([cx - s // 7, 0, cx + s // 7, s * 3], fill=150)
        d.rectangle([cx - s // 20, 0, cx + s // 20, s * 3], fill=230)
        band = band.filter(ImageFilter.GaussianBlur(s / 40)).rotate(-30, resample=Image.BICUBIC)
        band = band.crop((s, s, 2 * s, 2 * s))
        mask = ImageChops.multiply(band, icon.split()[3])
        frame.paste(Image.new("RGBA", (s, s), (255, 255, 255, 255)), (0, 0), ImageChops.multiply(mask, Image.new("L", (s, s), 150)))
    return frame


def fx_pulse(icon, t, bg):
    s = icon.width
    k = math.sin(math.pi * t) ** 2          # 0 -> 1 -> 0
    frame = base(s, bg)
    glow = icon.split()[3].filter(ImageFilter.GaussianBlur(s / 18))
    glow_layer = Image.new("RGBA", (s, s), (255, 255, 255, 0))
    glow_layer.putalpha(glow.point(lambda a: int(a * 0.55 * k)))
    frame.alpha_composite(glow_layer)
    place(frame, icon, scale=1 + 0.07 * k)
    return frame


def fx_float(icon, t, bg):
    s = icon.width
    lift = math.sin(math.pi * t) ** 2       # up and back down once per loop
    frame = base(s, bg)
    shadow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    r = s * (0.34 - 0.06 * lift)
    d.ellipse([s / 2 - r, s * 0.92 - r * 0.16, s / 2 + r, s * 0.92 + r * 0.16], fill=(0, 0, 0, int(110 * lift)))
    frame.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(s / 50)))
    place(frame, icon, scale=1 - 0.12 * lift, dy=-0.07 * lift)
    return frame


def fx_flip(icon, t, bg):
    s = icon.width
    p = ease((t - 0.1) / 0.6)               # one full turn, then rest
    c = math.cos(2 * math.pi * p)
    frame = base(s, bg)
    face = icon if c >= 0 else icon.transpose(Image.FLIP_LEFT_RIGHT)
    shade = 1 - 0.35 * (1 - abs(c))
    if shade < 1:
        r, g, b, a = face.split()
        face = Image.merge("RGBA", [ch.point(lambda v: int(v * shade)) for ch in (r, g, b)] + [a])
    place(frame, face, sx=max(abs(c), 0.02))
    return frame


def fx_glitch(icon, t, bg):
    s = icon.width
    frame = base(s, bg)
    n = int(t * 1000)
    burst = 0.30 < t < 0.42 or 0.55 < t < 0.60
    if not burst:
        frame.alpha_composite(icon)
        return frame
    rnd = random.Random(n)
    off = max(2, s // 40)
    r, g, b, a = icon.split()
    shifted = Image.merge("RGBA", (
        ImageChops.offset(r, rnd.randint(-off, off) * 2, 0),
        g,
        ImageChops.offset(b, -rnd.randint(-off, off) * 2, 0),
        a,
    ))
    frame.alpha_composite(shifted)
    for _ in range(rnd.randint(3, 6)):     # horizontal slice tears
        y = rnd.randrange(0, s - s // 12)
        h = rnd.randint(s // 60, s // 12)
        sl = frame.crop((0, y, s, y + h))
        frame.paste(ImageChops.offset(sl, rnd.randint(-s // 10, s // 10), 0), (0, y))
    return frame


def fx_wiggle(icon, t, bg):
    s = icon.width
    angle = 9 * math.sin(4 * math.pi * t) * math.sin(math.pi * t)
    frame = base(s, bg)
    place(frame, icon, scale=1 - 0.1 * math.sin(math.pi * t), angle=angle)
    return frame


FX = {name: globals()[f"fx_{name}"] for name in EFFECTS}


# ---------------------------------------------------------------- render

def render(src: Path, out: Path, effect: str, size: int, frames: int, ms: int, bg: str) -> int:
    icon = load_icon(src, size)
    colour = auto_background(icon) if bg == "auto" else parse_hex(bg)
    rgba = [FX[effect](icon, i / frames, colour) for i in range(frames)]
    rgb = [f.convert("RGB") for f in rgba]
    # One shared palette from every frame, so colours don't flicker between frames.
    sheet = Image.new("RGB", (size, size * len(rgb)))
    for i, f in enumerate(rgb):
        sheet.paste(f, (0, i * size))
    palette = sheet.quantize(colors=255, method=Image.MEDIANCUT)
    pal_frames = [f.quantize(palette=palette, dither=Image.NONE) for f in rgb]
    out.parent.mkdir(parents=True, exist_ok=True)
    pal_frames[0].save(out, save_all=True, append_images=pal_frames[1:], duration=ms,
                       loop=0, optimize=True, disposal=1)
    return out.stat().st_size


def main() -> None:
    ap = argparse.ArgumentParser(description="Turn a still icon into a looping animated GIF.")
    ap.add_argument("icon", type=Path, help="PNG, JPG or WEBP. Square works best.")
    ap.add_argument("--effect", default="shine", choices=EFFECTS + ("all",))
    ap.add_argument("-o", "--out", type=Path, help="output .gif (default: <icon>-<effect>.gif)")
    ap.add_argument("--size", type=int, default=512, help="pixels per side (default 512)")
    ap.add_argument("--frames", type=int, default=36, help="frames per loop (default 36)")
    ap.add_argument("--ms", type=int, default=40, help="milliseconds per frame (default 40)")
    ap.add_argument("--bg", default="auto", help="background hex like #111214, or auto")
    a = ap.parse_args()

    effects = EFFECTS if a.effect == "all" else (a.effect,)
    for fx in effects:
        out = a.out if (a.out and len(effects) == 1) else a.icon.with_name(f"{a.icon.stem}-{fx}.gif")
        n = render(a.icon, out, fx, a.size, a.frames, a.ms, a.bg)
        print(f"{fx:7s} -> {out}  ({n / 1024:.0f} KB, {a.frames} frames, {a.frames * a.ms / 1000:.2f}s loop)")


if __name__ == "__main__":
    main()
