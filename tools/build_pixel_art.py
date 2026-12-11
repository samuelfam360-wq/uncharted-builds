"""Builds the pixel art in public/art/pixel from Samuel's Canva art in art-src/canva.
Run: python3 tools/build_pixel_art.py   (needs Pillow)
Each sprite is made twice: @1 (one art pixel per game pixel, chunky) and @2 (two per game pixel, finer)."""
import os, sys
from PIL import Image, ImageOps
sys.path.insert(0, os.path.dirname(__file__))
from pixelate import pixelate

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "art-src", "canva")
OUT = os.path.join(ROOT, "public", "art", "pixel")
os.makedirs(OUT, exist_ok=True)

# name -> (source file, height in game pixels)
SPRITES = {
    "hero-idle": ("hero-swordsman-idle", 44),
    "hero-walk": ("hero-swordsman-walk", 44),
    "hero-attack": ("hero-swordsman-attack", 44),
    "slime": ("monster-green_slime", 24),
    "bat": ("monster-mire_bat", 20),
    "rabbit": ("monster-horned_rabbit", 28),
}

def quant(im, colors):
    return im.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")

def build(scale):
    for name, (src, h) in SPRITES.items():
        pixelate(os.path.join(SRC, src + ".webp"), os.path.join(OUT, f"{name}@{scale}.png"), h * scale, 20 if scale == 1 else 32)
    # Far backdrop: the dusk meadow, its grass line just above the field's ground.
    sky = Image.open(os.path.join(SRC, "sky-dusk.webp")).convert("RGB").crop((0, 0, 1600, 760))
    k = 400 / 700 * scale
    sky = sky.resize((round(1600 * k), round(760 * k)), Image.LANCZOS)
    quant(sky, 40 if scale == 1 else 64).save(os.path.join(OUT, f"sky-meadow@{scale}.png"))
    # Ground: grass and dirt, two tiles tall, mirrored so it repeats without a seam.
    g = Image.open(os.path.join(SRC, "ground.webp")).convert("RGB")
    gh = 64 * scale
    g = g.resize((round(g.width * gh / g.height), gh), Image.LANCZOS)
    tile = Image.new("RGB", (g.width * 2, gh)); tile.paste(g, (0, 0)); tile.paste(ImageOps.mirror(g), (g.width, 0))
    quant(tile, 24 if scale == 1 else 40).save(os.path.join(OUT, f"ground-meadow@{scale}.png"))
    # Platform top: the grass band only.
    band = Image.open(os.path.join(SRC, "ground.webp")).convert("RGB").crop((0, 0, 768, 120))
    ph = 14 * scale
    band = band.resize((round(768 * ph / 120), ph), Image.LANCZOS)
    pt = Image.new("RGB", (band.width * 2, ph)); pt.paste(band, (0, 0)); pt.paste(ImageOps.mirror(band), (band.width, 0))
    quant(pt, 16 if scale == 1 else 24).save(os.path.join(OUT, f"ledge-meadow@{scale}.png"))

for s in (1, 2):
    build(s)
print("done", sorted(os.listdir(OUT)))
