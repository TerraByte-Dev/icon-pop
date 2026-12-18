"""Run with: python -m pytest tests  (or plain: python tests/test_pop.py)"""
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageSequence

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pop  # noqa: E402


def sample(path: Path) -> Path:
    img = Image.new("RGBA", (300, 200), (0, 0, 0, 0))
    ImageDraw.Draw(img).ellipse([40, 10, 260, 190], fill=(255, 176, 32, 255))
    img.save(path)
    return path


def test_frame_zero_is_the_clean_icon():
    with tempfile.TemporaryDirectory() as d:
        icon = pop.load_icon(sample(Path(d) / "i.png"), 128)
        bg = pop.auto_background(icon)
        ref = pop.base(128, bg)
        ref.alpha_composite(icon)
        for name, fx in pop.FX.items():
            diff = ImageChops.difference(fx(icon, 0.0, bg).convert("RGB"), ref.convert("RGB"))
            assert diff.getbbox() is None, name


def test_every_effect_writes_a_looping_gif():
    with tempfile.TemporaryDirectory() as d:
        src = sample(Path(d) / "i.png")
        for name in pop.EFFECTS:
            out = Path(d) / f"{name}.gif"
            pop.render(src, out, name, 96, 12, 40, "auto")
            with Image.open(out) as gif:
                assert gif.size == (96, 96), name
                assert gif.info.get("loop") == 0, name
                assert sum(1 for _ in ImageSequence.Iterator(gif)) > 1, name


if __name__ == "__main__":
    test_frame_zero_is_the_clean_icon()
    test_every_effect_writes_a_looping_gif()
    print("ok")
