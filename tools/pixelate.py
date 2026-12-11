# Turn Canva art into pixel sprites: crop, downscale, hard alpha, fewer colours, dark outline.
import sys
from PIL import Image, ImageFilter
def pixelate(src, dst, height, colors=24, outline=(26,18,40,255)):
    im = Image.open(src).convert("RGBA")
    im = im.crop(im.getbbox())
    w = max(1, round(im.width * height / im.height))
    small = im.convert("RGBa").resize((w, height), Image.LANCZOS).convert("RGBA")
    a = small.getchannel("A").point(lambda v: 255 if v >= 110 else 0)
    rgb = small.convert("RGB")
    q = rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", (w + 2, height + 2), (0,0,0,0))
    body = q.convert("RGBA"); body.putalpha(a)
    # outline: any empty pixel next to a filled one
    mask = Image.new("L", out.size, 0); mask.paste(a, (1,1))
    grown = mask.filter(ImageFilter.MaxFilter(3))
    ol = Image.new("RGBA", out.size, outline); ol.putalpha(grown)
    out.alpha_composite(ol); out.alpha_composite(body, (1,1))
    out.save(dst)
if __name__ == "__main__":
    src, dst, h = sys.argv[1], sys.argv[2], int(sys.argv[3]); c = int(sys.argv[4]) if len(sys.argv) > 4 else 24
    pixelate(src, dst, h, c)
