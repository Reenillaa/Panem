#!/usr/bin/env python3
"""Hoja de contactos para INSPECCIONAR piezas (no es arte del juego).

  $PY -I contact_sheet.py OUT.png img1.png img2.png ... [--scale 2] [--h 360]
Coloca cada imagen (con alfa) sobre damero, escalada nearest a la misma altura, con su indice.
"""
import sys
from PIL import Image, ImageDraw

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opts = dict(zip(sys.argv[1::1], sys.argv[2::1]))
H = int(opts.get("--h", 360))
out, files = args[0], [a for a in args[1:] if a != opts.get("--h")]
tiles = []
for i, f in enumerate(files):
    im = Image.open(f).convert("RGBA")
    k = max(1, H // im.height) if im.height < H else 1
    im = im.resize((im.width * k, im.height * k), Image.NEAREST) if k > 1 else im.resize((int(im.width * H / im.height), H), Image.NEAREST)
    bg = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(bg)
    for y in range(0, im.height, 16):
        for x in range(0, im.width, 16):
            d.rectangle([x, y, x + 15, y + 15], fill=(200, 200, 200, 255) if (x // 16 + y // 16) % 2 else (150, 150, 150, 255))
    bg.alpha_composite(im)
    ImageDraw.Draw(bg).text((4, 4), str(i), fill=(255, 0, 0, 255))
    tiles.append(bg)
W = sum(t.width for t in tiles) + 8 * (len(tiles) + 1)
sheet = Image.new("RGBA", (W, max(t.height for t in tiles) + 16), (40, 40, 40, 255))
x = 8
for t in tiles:
    sheet.paste(t, (x, 8)); x += t.width + 8
sheet.save(out)
print(out, sheet.size)
