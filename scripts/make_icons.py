"""Draws the app icon (a plus and a dot, from the first discovery)."""
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parent.parent / "app" / "icons"
out.mkdir(parents=True, exist_ok=True)
for size in (192, 512):
    s = size / 512
    im = Image.new("RGB", (size, size), "#FF5A3C")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([96 * s, 150 * s, 416 * s, 362 * s], radius=22 * s, fill="#FFFFFF")
    w = 22 * s
    d.rounded_rectangle([150 * s, 256 * s - w / 2, 230 * s, 256 * s + w / 2], radius=w / 2, fill="#1D1B2F")
    d.rounded_rectangle([190 * s - w / 2, 216 * s, 190 * s + w / 2, 296 * s], radius=w / 2, fill="#1D1B2F")
    d.ellipse([300 * s, 222 * s, 368 * s, 290 * s], fill="#1D1B2F")
    im.save(out / f"icon-{size}.png")
print("icons written")
