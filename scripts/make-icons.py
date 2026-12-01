"""Generates the app icons (original balance-scale mark in brand colors).
Run: python scripts/make-icons.py   -> writes into assets/
"""
from PIL import Image, ImageDraw, ImageFilter

BG = (14, 11, 22)
GLOW = (90, 40, 170)
LILAC = (176, 124, 255)
WHITE = (242, 238, 248)
S = 4  # supersampling for smooth edges


def background(size):
    im = Image.new("RGB", (size, size), BG)
    glow = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(glow)
    r = size * 0.42
    d.ellipse((size / 2 - r, size * 0.30 - r, size / 2 + r, size * 0.30 + r), fill=GLOW)
    return Image.blend(im, glow.filter(ImageFilter.GaussianBlur(size * 0.16)), 0.9)


def scale_mark(size, color=WHITE, accent=LILAC, scale=0.62):
    """Balance scale centered in a transparent square; `scale` = fraction of the canvas it spans."""
    n = size * S
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    w = n * scale
    cx, top = n / 2, n * (1 - scale) / 2
    stroke = w * 0.045
    beam_y = top + w * 0.22
    arm = w * 0.42
    # pole, base, top knob
    d.rounded_rectangle((cx - stroke / 2, beam_y, cx + stroke / 2, top + w * 0.88), radius=stroke / 2, fill=color)
    d.rounded_rectangle((cx - w * 0.22, top + w * 0.86, cx + w * 0.22, top + w * 0.86 + stroke * 1.6), radius=stroke, fill=color)
    k = w * 0.07
    d.ellipse((cx - k, beam_y - k * 1.9, cx + k, beam_y + k * 0.1), fill=accent)
    # beam
    d.rounded_rectangle((cx - arm, beam_y - stroke / 2, cx + arm, beam_y + stroke / 2), radius=stroke / 2, fill=color)
    # strings + pans (left slightly lower: someone is more right)
    for side, drop in ((-1, w * 0.36), (1, w * 0.30)):
        x = cx + side * arm
        pan_y = beam_y + drop
        half = w * 0.17
        d.line((x, beam_y, x - half, pan_y), fill=color, width=int(stroke * 0.45))
        d.line((x, beam_y, x + half, pan_y), fill=color, width=int(stroke * 0.45))
        d.pieslice((x - half, pan_y - half * 0.55, x + half, pan_y + half * 0.55), 0, 180, fill=accent if side < 0 else color)
    return im.resize((size, size), Image.LANCZOS)


def compose(size, mark_scale, with_bg=True):
    base = background(size).convert("RGBA") if with_bg else Image.new("RGBA", (size, size), (0, 0, 0, 0))
    base.alpha_composite(scale_mark(size, scale=mark_scale))
    return base


if __name__ == "__main__":
    compose(1024, 0.62).convert("RGB").save("assets/icon.png")
    compose(1024, 0.8, with_bg=False).save("assets/splash-icon.png")  # splash bg color comes from app.json
    compose(48, 0.78).save("assets/favicon.png")
    # Android adaptive: foreground mark inside the ~66% safe zone, background separate
    compose(512, 0.42, with_bg=False).save("assets/android-icon-foreground.png")
    background(512).save("assets/android-icon-background.png")
    mono = scale_mark(432, color=(255, 255, 255), accent=(255, 255, 255), scale=0.5)
    mono.save("assets/android-icon-monochrome.png")
    # Link preview (WhatsApp/Instagram/X): 1200x630, served from public/og.png
    from PIL import ImageFont
    import os
    og = background(1200).crop((0, 120, 1200, 750)).convert("RGBA")
    og.alpha_composite(scale_mark(480, scale=0.74), (50, 80))  # arms reach 0.59w from center, keep scale <= 0.8
    d = ImageDraw.Draw(og)
    font = lambda size: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", size)
    d.text((560, 200), "Quem Tá", font=font(92), fill=WHITE)
    d.text((560, 300), "Certo?", font=font(92), fill=LILAC)
    d.text((562, 430), "Você discute. A gente julga.", font=font(40), fill=(190, 182, 205))
    os.makedirs("public", exist_ok=True)
    og.convert("RGB").save("public/og.png")
    print("icons written")
