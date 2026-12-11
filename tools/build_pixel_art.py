"""Builds the game's pixel art in public/art/pixel from Samuel's Canva art in art-src/canva.
Run: python3 tools/build_pixel_art.py   (needs Pillow)
Look B (picked 11 Dec 2026): two art pixels per game pixel. Sizes below are in game pixels.
Also writes public/art/pixel/anchors.json: for each sprite, where its body centre sits (0..1 across the width),
so wide attack frames stay lined up with the idle frame."""
import json, os, sys, colorsys
from PIL import Image, ImageDraw, ImageOps
sys.path.insert(0, os.path.dirname(__file__))
from pixelate import pixelate

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "art-src", "canva")
OUT = os.path.join(ROOT, "public", "art", "pixel")
S = 2  # art pixels per game pixel
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith(".png"): os.remove(os.path.join(OUT, f))

HERO_CLASSES = ["free", "swordsman", "mage", "assassin", "ranger", "saint", "monk", "tanker", "blacksmith", "gunslinger", "tamer"]
HERO_H = 44
anchors = {}

def head_anchor(path):
    # Centre of the top third of the sprite (head and shoulders), as a share of the width.
    im = Image.open(path); a = im.getchannel("A"); w, h = im.size
    xs = [x for y in range(int(h * 0.05), int(h * 0.35)) for x in range(w) if a.getpixel((x, y)) > 0]
    return round(sum(xs) / len(xs) / w, 3) if xs else 0.5

def quant(im, colors):
    return im.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")

def shift(im, hue=0.0, sat=1.0, val=1.0, tint=None):
    """Hue turn (0..1), saturation and brightness multipliers; keeps alpha."""
    im = im.convert("RGBA"); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            hh = (hh + hue) % 1; ss = min(1, ss * sat); vv = min(1, vv * val)
            r2, g2, b2 = colorsys.hsv_to_rgb(hh, ss, vv)
            if tint:
                k = tint[3]; r2 = r2 * (1 - k) + tint[0] / 255 * k; g2 = g2 * (1 - k) + tint[1] / 255 * k; b2 = b2 * (1 - k) + tint[2] / 255 * k
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return im

def sprite(name, src_path, h, colors=32):
    dst = os.path.join(OUT, f"{name}.png")
    pixelate(src_path, dst, h * S, colors)
    anchors[name] = head_anchor(dst)

# ---- heroes: one look per weapon type ----
for c in HERO_CLASSES:
    for pose in ("idle", "walk", "attack"):
        sprite(f"hero-{c}-{pose}", os.path.join(SRC, f"hero-{c}-{pose}.webp"), HERO_H)

# ---- monsters ----
sprite("slime", os.path.join(SRC, "monster-green_slime.webp"), 24)
tmp = os.path.join(OUT, "_tmp.png")
shift(Image.open(os.path.join(SRC, "monster-green_slime.webp")), hue=-0.2, sat=1.2, val=1.05).save(tmp)
sprite("slime-special", tmp, 30)
shift(Image.open(os.path.join(SRC, "monster-green_slime.webp")), hue=0.45, sat=1.1, val=0.95).save(tmp)
sprite("slime-exam", tmp, 30)
sprite("bat", os.path.join(SRC, "monster-mire_bat.webp"), 22)

def draw_shroom(path):
    # Grudgeshroom: grumpy red-capped mushroom (drawn here, Samuel's Canva set has none).
    W, H = 400, 440; im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    d.ellipse((140, 380, 200, 430), fill=(90, 60, 50)); d.ellipse((200, 380, 260, 430), fill=(90, 60, 50))  # feet
    d.rounded_rectangle((120, 200, 280, 410), 60, fill=(244, 230, 210)); d.rounded_rectangle((120, 330, 280, 410), 50, fill=(222, 200, 176))  # stem
    d.ellipse((150, 260, 186, 300), fill=(30, 20, 30)); d.ellipse((214, 260, 250, 300), fill=(30, 20, 30))  # eyes
    d.ellipse((160, 266, 172, 278), fill=(255, 255, 255)); d.ellipse((224, 266, 236, 278), fill=(255, 255, 255))
    d.polygon([(140, 232), (196, 256), (192, 268), (136, 246)], fill=(60, 30, 30)); d.polygon([(260, 232), (204, 256), (208, 268), (264, 246)], fill=(60, 30, 30))  # angry brows
    d.arc((175, 318, 225, 350), 200, 340, fill=(60, 30, 30), width=8)  # frown
    d.ellipse((150, 300, 178, 316), fill=(255, 160, 170)); d.ellipse((222, 300, 250, 316), fill=(255, 160, 170))  # blush
    d.pieslice((10, 10, 390, 330), 180, 360, fill=(200, 50, 60)); d.rectangle((10, 168, 390, 200), fill=(200, 50, 60))  # cap
    d.rounded_rectangle((10, 170, 390, 214), 22, fill=(150, 30, 50))
    d.pieslice((40, 30, 300, 260), 200, 290, fill=(236, 96, 100))  # cap shine
    for (x, y, r) in [(90, 110, 30), (200, 60, 26), (300, 120, 34), (160, 150, 20), (250, 170, 16), (40, 170, 14)]:
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 246, 236))
    im.save(path)

def draw_apple(path):
    # Rotcore Knight: a cursed apple in a knight's visor with a tiny sword (drawn here, not in the Canva set).
    W, H = 460, 460; im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    d.ellipse((120, 400, 190, 450), fill=(70, 50, 60)); d.ellipse((230, 400, 300, 450), fill=(70, 50, 60))  # boots
    d.ellipse((40, 90, 380, 420), fill=(170, 28, 48)); d.ellipse((70, 110, 230, 300), fill=(214, 60, 74))  # body and shine
    d.ellipse((96, 130, 150, 190), fill=(250, 150, 160))
    d.ellipse((250, 300, 330, 370), fill=(110, 70, 40)); d.ellipse((268, 316, 300, 346), fill=(80, 50, 30))  # rot spot
    d.rounded_rectangle((60, 180, 360, 270), 30, fill=(150, 160, 176)); d.rounded_rectangle((60, 180, 360, 200), 10, fill=(206, 214, 226))  # visor
    d.rectangle((110, 216, 310, 238), fill=(24, 20, 34))
    d.rectangle((140, 220, 170, 234), fill=(255, 210, 90)); d.rectangle((250, 220, 280, 234), fill=(255, 210, 90))  # glowing eyes
    d.rounded_rectangle((200, 30, 222, 110), 8, fill=(100, 64, 40))  # stalk
    d.polygon([(222, 60), (300, 20), (330, 50), (260, 90)], fill=(70, 160, 70)); d.line((226, 64, 310, 36), fill=(40, 110, 50), width=6)  # leaf
    d.polygon([(380, 120), (400, 120), (400, 330), (380, 330)], fill=(206, 214, 226)); d.polygon([(380, 120), (390, 90), (400, 120)], fill=(230, 236, 244))  # sword
    d.rectangle((356, 330, 424, 346), fill=(200, 160, 60)); d.rectangle((382, 346, 398, 400), fill=(110, 70, 40))
    im.save(path)

draw_shroom(tmp); sprite("shroom", tmp, 28)
draw_apple(tmp); sprite("apple", tmp, 30)

# ---- NPC for the front desk (the Canva villager) ----
sprite("villager-a", os.path.join(SRC, "villager-a.webp"), 40)
sprite("villager-b", os.path.join(SRC, "villager-b.webp"), 40)
os.remove(tmp)

# ---- field backdrops, ground and ledges for each zone ----
def sky(name, src, grass_y, img_h, post=None):
    im = Image.open(os.path.join(SRC, src)).convert("RGB")
    im = im.crop((0, 0, im.width, img_h))
    k = 400 / grass_y * S
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if post: im = post(im)
    quant(im, 64).save(os.path.join(OUT, f"{name}.png"))

sky("sky-meadow", "sky-dusk.webp", 700, 760)
sky("sky-orchard", "sky-dusk.webp", 700, 760, lambda im: shift(im, hue=0.1, sat=1.15, val=0.62, tint=(60, 0, 30, 0.18)).convert("RGB"))
sky("sky-cave", "sky-cave.webp", 780, 904)

g = Image.open(os.path.join(SRC, "ground.webp")).convert("RGB")
def ground(name, post=None):
    gh = 64 * S
    gi = g.resize((round(g.width * gh / g.height), gh), Image.LANCZOS)
    if post: gi = post(gi).convert("RGB")
    tile = Image.new("RGB", (gi.width * 2, gh)); tile.paste(gi, (0, 0)); tile.paste(ImageOps.mirror(gi), (gi.width, 0))
    quant(tile, 40).save(os.path.join(OUT, f"ground-{name}.png"))
    band = g.crop((0, 0, g.width, 120)); ph = 14 * S
    band = band.resize((round(g.width * ph / 120), ph), Image.LANCZOS)
    if post: band = post(band).convert("RGB")
    pt = Image.new("RGB", (band.width * 2, ph)); pt.paste(band, (0, 0)); pt.paste(ImageOps.mirror(band), (band.width, 0))
    quant(pt, 24).save(os.path.join(OUT, f"ledge-{name}.png"))

ground("meadow")
ground("cave", lambda im: ImageOps.colorize(ImageOps.autocontrast(im.convert("L")), black=(30, 22, 58), mid=(92, 74, 150), white=(206, 190, 250)))
ground("orchard", lambda im: ImageOps.colorize(ImageOps.autocontrast(im.convert("L")), black=(30, 12, 24), mid=(112, 56, 66), white=(222, 156, 128)))

with open(os.path.join(OUT, "anchors.json"), "w") as f:
    json.dump(anchors, f, indent=0, sort_keys=True)
print(len(os.listdir(OUT)), "files")
