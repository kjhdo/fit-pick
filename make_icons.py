"""FITPICK 앱 아이콘 생성 (다크 + 라임 덤벨 마크)"""
from PIL import Image, ImageDraw, ImageFilter
import os

OUT = os.path.join(os.path.dirname(__file__), "icons")
os.makedirs(OUT, exist_ok=True)

LIME = (204, 249, 74)
LIME_DIM = (140, 190, 40)
BG = (10, 13, 17)


def make(size, maskable=False):
    S = size * 4  # supersample
    img = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(img)

    # background glow
    glow = Image.new("RGB", (S, S), BG)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-S * 0.3, -S * 0.45, S * 0.95, S * 0.55], fill=(34, 48, 16))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
    img = Image.blend(img, glow, 0.9)
    d = ImageDraw.Draw(img)

    # rounded square border (slightly inset) for a card feel
    inset = S * (0.14 if maskable else 0.06)
    d.rounded_rectangle([inset, inset, S - inset, S - inset], radius=S * 0.22,
                        outline=(40, 48, 58), width=max(2, int(S * 0.012)))

    cx, cy = S / 2, S / 2
    scale = 0.30 if maskable else 0.36   # dumbbell half-width relative to size
    bar_w = 0.055 * S
    plate_w = 0.075 * S
    plate_h = 0.115 * S
    plate_h2 = 0.165 * S

    # bar
    d.rounded_rectangle([cx - scale * S, cy - bar_w / 2, cx + scale * S, cy + bar_w / 2],
                        radius=bar_w / 2, fill=LIME)

    # plates
    def box(xa, xb_value, half_h):
        return [min(xa, xb_value), cy - half_h, max(xa, xb_value), cy + half_h]

    for sign in (-1, 1):
        x = cx + sign * scale * S
        d.rounded_rectangle(box(x, x + sign * plate_w, plate_h / 2),
                            radius=S * 0.012, fill=LIME)
        x2 = x + sign * plate_w * 1.15
        d.rounded_rectangle(box(x2, x2 + sign * plate_w * 0.9, plate_h2 / 2),
                            radius=S * 0.014, fill=LIME_DIM)

    # small ring accent bottom-right
    r = S * 0.055
    rx, ry = S * 0.78, S * 0.77
    d.ellipse([rx - r, ry - r, rx + r, ry + r], outline=(103, 232, 249), width=max(2, int(S * 0.012)))

    return img.resize((size, size), Image.LANCZOS)


for s in (192, 512):
    make(s).save(os.path.join(OUT, f"icon-{s}.png"))
make(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
print("icons written:", os.listdir(OUT))
