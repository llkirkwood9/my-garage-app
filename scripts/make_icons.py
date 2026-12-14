"""Draws the app icon, Android adaptive icon layers and splash image into assets/images.

Usage: python scripts/make_icons.py assets/images   (needs Pillow)
"""
import sys
from PIL import Image, ImageDraw

OUT = sys.argv[1]
SIZE = 1024
SS = 4  # supersample
BIG = SIZE * SS
TOP, BOTTOM = (22, 163, 74), (21, 128, 61)  # green-600 -> green-700
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)


def gradient():
    img = Image.new("RGBA", (BIG, BIG))
    px = ImageDraw.Draw(img)
    for y in range(BIG):
        t = y / (BIG - 1)
        c = tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)) + (255,)
        px.line([(0, y), (BIG, y)], fill=c)
    return img


def glyph(img, scale, cut):
    """Car in a garage. Unit coords centred on 0, glyph about 1.0 wide; `cut` fills the holes."""
    d = ImageDraw.Draw(img)
    c = BIG / 2
    u = BIG * scale
    P = lambda x, y: (c + x * u, c + y * u)
    w = round(0.085 * u)
    # Roof and walls.
    d.line([P(-0.40, 0.42), P(-0.40, -0.07), P(0, -0.40), P(0.40, -0.07), P(0.40, 0.42)], fill=WHITE, width=w, joint="curve")
    for x, y in ((-0.40, -0.07), (0.40, -0.07), (0, -0.40), (-0.40, 0.42), (0.40, 0.42)):
        r = w / 2
        cx, cy = P(x, y)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=WHITE)
    # Car: cabin, body, wheels.
    d.polygon([P(-0.20, 0.08), P(-0.135, -0.07), P(0.135, -0.07), P(0.20, 0.08)], fill=WHITE)
    d.polygon([P(-0.145, 0.06), P(-0.105, -0.035), P(0.105, -0.035), P(0.145, 0.06)], fill=cut)
    d.rounded_rectangle([P(-0.29, 0.06), P(0.29, 0.30)], radius=0.06 * u, fill=WHITE)
    for x in (-0.18, 0.18):
        cx, cy = P(x, 0.175)
        r = 0.042 * u
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=cut)
    d.rounded_rectangle([P(-0.075, 0.16), P(0.075, 0.19)], radius=0.015 * u, fill=cut)
    for x0, x1 in ((-0.265, -0.155), (0.155, 0.265)):
        d.rounded_rectangle([P(x0, 0.27), P(x1, 0.38)], radius=0.025 * u, fill=WHITE)


def save(img, name):
    img.resize((SIZE, SIZE), Image.LANCZOS).save(f"{OUT}/{name}")


# iOS / general icon: full bleed, opaque (iOS rounds the corners itself).
layer = Image.new("RGBA", (BIG, BIG), CLEAR)
glyph(layer, 0.62, CLEAR)
save(Image.alpha_composite(gradient(), layer).convert("RGB"), "icon.png")
# Android adaptive: background and transparent foreground inside the 66% safe zone.
save(gradient(), "android-icon-background.png")
fg = Image.new("RGBA", (BIG, BIG), CLEAR)
glyph(fg, 0.42, CLEAR)
save(fg, "android-icon-foreground.png")
mono = Image.new("RGBA", (BIG, BIG), CLEAR)
glyph(mono, 0.42, CLEAR)
save(mono, "android-icon-monochrome.png")
# Splash: the glyph alone; app.json sets the green background.
splash = Image.new("RGBA", (BIG, BIG), CLEAR)
glyph(splash, 0.80, CLEAR)
save(splash, "splash-icon.png")
