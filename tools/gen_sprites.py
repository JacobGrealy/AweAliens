#!/usr/bin/env python3
"""Generate cute procedural pixel-ish sprites (PNG, transparent) into public/sprites/.

Run: python3 tools/gen_sprites.py   (then `npm run build` to bundle).
Also writes a contact-sheet montage to .verify/sprite-sheet.png for quick review.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'sprites')
SHEET = os.path.join(ROOT, '.verify', 'sprite-sheet.png')
os.makedirs(OUT, exist_ok=True)
os.makedirs(os.path.dirname(SHEET), exist_ok=True)

S = 64
SS = 4  # supersample factor for antialiased edges
INK = (30, 26, 24, 255)


class _Zoom:
    """ImageDraw proxy that scales coordinate boxes + stroke widths by SS."""

    def __init__(self, im):
        self._d = ImageDraw.Draw(im)

    def _attrs(self, kw):
        return {k: (v * SS if k == 'width' else v) for k, v in kw.items()}

    def _scale(self, v):
        if isinstance(v, (int, float)):
            return v * SS
        if isinstance(v, (list, tuple)):
            if all(isinstance(c, (int, float)) for c in v):
                return [c * SS for c in v]
            return [self._scale(p) for p in v]
        return v

    def __getattr__(self, name):
        fn = getattr(self._d, name)

        def call(box=None, *a, **kw):
            if box is not None:
                box = self._scale(box)
            return fn(*((box, *a) if box is not None else a), **self._attrs(kw))

        return call


def new():
    img = Image.new('RGBA', (S * SS, S * SS), (0, 0, 0, 0))
    return img, _Zoom(img)


def eyes(d, cx, cy, gap=9, r=5, pupil=2, look=0, brow=True):
    for sx in (-1, 1):
        x = cx + sx * gap
        d.ellipse([x - r, cy - r, x + r, cy + r], fill=(255, 255, 255, 255), outline=INK, width=1)
        d.ellipse([x - pupil + look, cy - pupil, x + pupil + look, cy + pupil], fill=(20, 20, 30, 255))
        if brow:
            # comic brow: hard angled ink stroke (determined, not kawaii)
            d.line([x + sx * (r + 1), cy - r - 3, x - sx * (r - 1), cy - r - 1], fill=INK, width=2)


def smile(d, cx, cy, w=10):
    d.arc([cx - w, cy - w // 2, cx + w, cy + w], 20, 160, fill=INK, width=2)


def _shade(im):
    # Comic/poster cel shading: hard flat shadow steps, light from top-left.
    px = im.load()
    for y in range(S):
        for x in range(S):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            dsh = (x - S * 0.3) + (y - S * 0.28)
            if dsh > S * 0.62:
                f = 0.68
            elif dsh > S * 0.34:
                f = 0.85
            else:
                f = 1.05
            px[x, y] = (min(255, int(r * f)), min(255, int(g * f)), min(255, int(b * f)), a)
    return im


def _ink(im, w=2):
    # Bold uniform comic ink rim around the whole silhouette.
    px = im.load()
    mask = [[px[x, y][3] > 0 for x in range(S)] for y in range(S)]
    ink = (30, 20, 16, 255)
    for y in range(S):
        for x in range(S):
            if mask[y][x]:
                continue
            hit = False
            for dy in range(-w, w + 1):
                yy = y + dy
                if yy < 0 or yy >= S:
                    continue
                row = mask[yy]
                for dx in range(-w, w + 1):
                    xx = x + dx
                    if 0 <= xx < S and row[xx]:
                        hit = True
                        break
                if hit:
                    break
            if hit:
                px[x, y] = ink
    return im


def save(img, name):
    im = img.resize((S, S), Image.LANCZOS)
    _shade(im)
    _ink(im, 2)
    im.save(os.path.join(OUT, name + '.png'))


# ---- animals -------------------------------------------------------------
def scamper_monkey():
    img, d = new()
    fur, face = (150, 104, 58, 255), (226, 190, 140, 255)
    d.arc([46, 34, 64, 56], 200, 340, fill=fur, width=4)         # curly tail
    d.ellipse([8, 34, 18, 50], fill=fur, outline=INK)            # left arm
    d.ellipse([46, 34, 56, 50], fill=fur, outline=INK)           # right arm
    d.ellipse([18, 54, 30, 62], fill=fur, outline=INK)           # left foot
    d.ellipse([34, 54, 46, 62], fill=fur, outline=INK)           # right foot
    d.ellipse([18, 32, 46, 58], fill=fur, outline=INK)           # torso
    d.ellipse([24, 38, 40, 56], fill=face)                       # belly
    d.ellipse([6, 10, 20, 24], fill=fur, outline=INK)            # ears
    d.ellipse([44, 10, 58, 24], fill=fur, outline=INK)
    d.ellipse([16, 6, 48, 38], fill=fur, outline=INK)            # head
    d.ellipse([22, 16, 42, 36], fill=face)                       # muzzle
    eyes(d, 32, 22, gap=8)
    smile(d, 32, 30, 7)
    save(img, 'scamper_monkey')


def chip_chipmunk():
    img, d = new()
    fur, belly = (193, 102, 47, 255), (240, 214, 178, 255)
    d.ellipse([16, 8, 26, 20], fill=fur, outline=INK)           # ears
    d.ellipse([38, 8, 48, 20], fill=fur, outline=INK)
    d.ellipse([20, 50, 30, 58], fill=fur, outline=INK)          # feet
    d.ellipse([34, 50, 44, 58], fill=fur, outline=INK)
    d.ellipse([12, 12, 52, 54], fill=fur, outline=INK)          # body
    d.ellipse([22, 30, 42, 52], fill=belly)                     # belly
    d.arc([44, 26, 62, 50], 250, 60, fill=fur, width=6)         # big tail
    eyes(d, 32, 28, gap=8)
    d.rectangle([30, 36, 34, 42], fill=(255, 255, 255, 255), outline=INK)  # tooth
    save(img, 'chip_chipmunk')


def reggy_armadillo():
    img, d = new()
    shell, skin = (154, 165, 177, 255), (214, 190, 160, 255)
    d.ellipse([2, 40, 16, 48], fill=skin, outline=INK)          # tail
    d.rectangle([16, 50, 26, 58], fill=skin, outline=INK)       # feet
    d.rectangle([36, 50, 46, 58], fill=skin, outline=INK)
    d.ellipse([8, 22, 56, 56], fill=shell, outline=INK)         # shell dome
    for i, y in enumerate((30, 38, 46)):                        # bands
        d.arc([12, y - 6, 52, y + 6], 200, 340, fill=(120, 130, 142, 255), width=2)
    d.ellipse([40, 34, 60, 52], fill=skin, outline=INK)         # head poking out
    d.ellipse([42, 22, 48, 36], fill=skin, outline=INK)         # ears
    d.ellipse([52, 22, 58, 36], fill=skin, outline=INK)
    eyes(d, 48, 40, gap=5, r=3, pupil=1)
    save(img, 'reggy_armadillo')


def henry_groundhog():
    img, d = new()
    fur, belly = (138, 98, 64, 255), (214, 186, 150, 255)
    d.ellipse([18, 10, 28, 20], fill=fur, outline=INK)          # ears
    d.ellipse([36, 10, 46, 20], fill=fur, outline=INK)
    d.ellipse([20, 50, 30, 58], fill=fur, outline=INK)          # feet
    d.ellipse([34, 50, 44, 58], fill=fur, outline=INK)
    d.ellipse([14, 14, 50, 54], fill=fur, outline=INK)          # body
    d.ellipse([24, 32, 40, 52], fill=belly)
    eyes(d, 32, 28, gap=8)
    d.rectangle([29, 36, 35, 44], fill=(255, 255, 255, 255), outline=INK)  # buck teeth
    save(img, 'henry_groundhog')


def rory_rooster():
    img, d = new()
    body, comb = (216, 67, 21, 255), (211, 47, 47, 255)
    d.polygon([(26, 6), (30, 14), (34, 6), (38, 14), (42, 8), (40, 18), (24, 18)], fill=comb)  # comb
    d.polygon([(14, 40), (2, 34), (10, 44), (2, 46), (14, 48)], fill=(180, 50, 15, 255), outline=INK)  # tail
    d.rectangle([24, 52, 30, 60], fill=(255, 179, 0, 255), outline=INK)  # feet
    d.rectangle([36, 52, 42, 60], fill=(255, 179, 0, 255), outline=INK)
    d.ellipse([14, 14, 50, 54], fill=body, outline=INK)         # body
    d.ellipse([22, 34, 42, 52], fill=(240, 150, 90, 255))       # wing/belly
    d.polygon([(48, 26), (60, 30), (48, 34)], fill=(255, 179, 0, 255))  # beak
    d.ellipse([46, 34, 52, 42], fill=comb)                      # wattle
    eyes(d, 34, 26, gap=7)
    save(img, 'rory_rooster')


def tortuga_tortoise():
    img, d = new()
    shell, skin = (107, 142, 35, 255), (190, 200, 140, 255)
    d.ellipse([6, 20, 52, 56], fill=shell, outline=INK)         # shell
    for (x0, y0, x1, y1) in [(16, 28, 30, 40), (30, 26, 44, 38), (22, 40, 36, 52)]:
        d.polygon([(x0, (y0 + y1) // 2), ((x0 + x1) // 2, y0), (x1, (y0 + y1) // 2), ((x0 + x1) // 2, y1)],
                  outline=(70, 96, 24, 255))
    d.ellipse([44, 26, 60, 44], fill=skin, outline=INK)         # head
    eyes(d, 51, 33, gap=4, r=3, pupil=1)
    d.rectangle([10, 52, 20, 58], fill=skin, outline=INK)       # feet
    d.rectangle([34, 52, 44, 58], fill=skin, outline=INK)
    save(img, 'tortuga_tortoise')


# ---- aliens --------------------------------------------------------------
def zookie():
    img, d = new()
    skin = (110, 220, 84, 255)
    d.line([32, 4, 32, 12], fill=INK, width=2)                  # antenna
    d.ellipse([28, 0, 36, 8], fill=(255, 235, 59, 255), outline=INK)
    d.ellipse([16, 48, 26, 60], fill=skin, outline=INK)         # legs
    d.ellipse([38, 48, 48, 60], fill=skin, outline=INK)
    d.ellipse([6, 30, 16, 46], fill=skin, outline=INK)          # arms
    d.ellipse([48, 30, 58, 46], fill=skin, outline=INK)
    d.ellipse([16, 28, 48, 56], fill=skin, outline=INK)         # body
    d.ellipse([22, 34, 42, 52], fill=(160, 220, 120, 255))      # belly
    d.ellipse([14, 6, 50, 40], fill=skin, outline=INK)          # head
    d.ellipse([20, 16, 30, 30], fill=(20, 20, 30, 255))         # big black eyes
    d.ellipse([34, 16, 44, 30], fill=(20, 20, 30, 255))
    d.arc([26, 32, 38, 38], 20, 160, fill=INK, width=2)
    save(img, 'zookie')


def tinhead():
    img, d = new()
    metal = (207, 216, 220, 255)
    dark = (144, 164, 174, 255)
    d.line([32, 2, 32, 8], fill=INK, width=2)
    d.ellipse([28, 0, 36, 6], fill=(244, 67, 54, 255), outline=INK)
    d.rectangle([24, 50, 30, 60], fill=dark, outline=INK)       # legs
    d.rectangle([34, 50, 40, 60], fill=dark, outline=INK)
    d.rounded_rectangle([18, 40, 46, 54], 6, fill=metal, outline=INK)  # torso
    d.rounded_rectangle([14, 8, 50, 42], 8, fill=metal, outline=INK)   # box head
    d.rectangle([20, 18, 44, 28], fill=(25, 35, 45, 255), outline=INK)  # visor
    d.ellipse([24, 21, 28, 25], fill=(255, 138, 61, 255))
    d.ellipse([36, 21, 40, 25], fill=(255, 138, 61, 255))
    d.rectangle([24, 32, 40, 36], fill=dark, outline=INK)       # mouth grill
    save(img, 'tinhead')


def skitter_gleep():
    img, d = new()
    body = (201, 111, 47, 255)
    for i, y in enumerate((26, 34, 42)):                        # legs
        d.line([10, y, 20, y + 4], fill=INK, width=2)
        d.line([54, y, 44, y + 4], fill=INK, width=2)
    d.ellipse([18, 18, 46, 48], fill=body, outline=INK)         # body
    d.ellipse([24, 8, 40, 24], fill=body, outline=INK)          # head
    eyes(d, 32, 15, gap=5, r=3, pupil=1)
    d.line([26, 6, 22, 0], fill=INK, width=2)                   # antennae
    d.line([38, 6, 42, 0], fill=INK, width=2)
    save(img, 'skitter_gleep')


def brute_gleep():
    img, d = new()
    body = (120, 60, 60, 255)
    d.polygon([(16, 16), (10, 2), (24, 12)], fill=(230, 220, 200, 255), outline=INK)   # horns
    d.polygon([(48, 16), (54, 2), (40, 12)], fill=(230, 220, 200, 255), outline=INK)
    d.ellipse([16, 50, 28, 60], fill=body, outline=INK)         # feet
    d.ellipse([36, 50, 48, 60], fill=body, outline=INK)
    d.ellipse([10, 12, 54, 56], fill=body, outline=INK)         # big body
    d.ellipse([20, 34, 44, 52], fill=(160, 90, 90, 255))        # belly
    eyes(d, 32, 26, gap=9, r=4, pupil=2)
    d.rectangle([26, 38, 38, 42], fill=(255, 255, 255, 255), outline=INK)  # tusks
    save(img, 'brute_gleep')


# ---- spells --------------------------------------------------------------
def skunk_gas():
    img, d = new()
    puff = (150, 190, 120, 200)
    d.ellipse([10, 24, 34, 48], fill=puff)
    d.ellipse([26, 14, 52, 40], fill=puff)
    d.ellipse([20, 34, 44, 56], fill=puff)
    d.ellipse([26, 24, 30, 28], fill=(60, 80, 40, 255))
    d.ellipse([36, 24, 40, 28], fill=(60, 80, 40, 255))
    save(img, 'skunk_gas')


def rally_call():
    img, d = new()
    bird = (66, 165, 245, 255)
    d.ellipse([16, 20, 44, 46], fill=bird, outline=INK)         # bird body
    d.polygon([(40, 26), (54, 30), (40, 34)], fill=(255, 179, 0, 255))  # beak
    d.polygon([(20, 26), (8, 16), (22, 20)], fill=(30, 120, 200, 255))  # wing up
    eyes(d, 30, 28, gap=5, r=3, pupil=1)
    d.line([46, 12, 52, 6], fill=INK, width=2)                  # sound lines
    d.line([50, 18, 58, 14], fill=INK, width=2)
    save(img, 'rally_call')


def wall_patch():
    img, d = new()
    brick = (198, 198, 198, 255)
    d.rectangle([8, 16, 56, 52], fill=brick, outline=INK)       # wall block
    for y in (28, 40):
        d.line([8, y, 56, y], fill=INK, width=2)
    d.line([32, 16, 32, 28], fill=INK, width=2)
    d.line([20, 28, 20, 40], fill=INK, width=2)
    d.line([44, 28, 44, 40], fill=INK, width=2)
    d.line([32, 40, 32, 52], fill=INK, width=2)
    d.polygon([(40, 4), (52, 4), (46, 14)], fill=(255, 213, 79, 255), outline=INK)  # trowel spark
    save(img, 'wall_patch')


SPRITES = [
    scamper_monkey, chip_chipmunk, reggy_armadillo, henry_groundhog,
    rory_rooster, tortuga_tortoise, zookie, tinhead, skitter_gleep,
    brute_gleep, skunk_gas, rally_call, wall_patch,
]

if __name__ == '__main__':
    names = []
    for fn in SPRITES:
        fn()
        names.append(fn.__name__)
    # contact sheet for review
    cols = 5
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * 72, rows * 72), (135, 206, 235, 255))
    for i, n in enumerate(names):
        im = Image.open(os.path.join(OUT, n + '.png'))
        sheet.paste(im, ((i % cols) * 72 + 4, (i // cols) * 72 + 4), im)
    sheet.save(SHEET)
    print('wrote', len(names), 'sprites to', OUT)
    print('sheet:', SHEET)