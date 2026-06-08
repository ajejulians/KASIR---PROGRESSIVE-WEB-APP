from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys

OUT = Path(__file__).resolve().parent.parent / "static_frontend" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

COLOR = "#2563eb"  # blue-600


def make_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), COLOR)
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("segoeui.ttf", size=int(size * 0.45))
    except OSError:
        font = ImageFont.load_default()
    text = "K"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (size - tw) // 2 - bbox[0]
    y = (size - th) // 2 - bbox[1]
    draw.text((x, y), text, fill="white", font=font)
    return img


for px in (192, 512):
    make_icon(px).save(OUT / f"icon-{px}x{px}.png", "PNG")

print(f"Icons saved to {OUT}")
