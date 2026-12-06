#!/usr/bin/env python3
"""Extrae la paleta comun de un distrito a partir de su lamina aprobada (procesado, no dibujo).

  $PY -I make_palette.py --ref D09-cereales.png --crop 0,80,1402,800 --colors 40 \
      --sat 0.78 --val 0.92 --out ~/PanemArte/paletas/d9.png

--sat/--val < 1 apagan la lamina hacia el tono adulto/distopico de ART_DIRECTION.md.
Salida: PNG de 1 px por color (fila) + muestra ampliada *_muestra.png.
"""
import argparse, colorsys, os
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("--ref", required=True); p.add_argument("--crop", default="")
p.add_argument("--colors", type=int, default=40)
p.add_argument("--sat", type=float, default=0.8); p.add_argument("--val", type=float, default=0.92)
p.add_argument("--extra", default="", help="colores extra hex separados por coma (p.ej. negros de contorno)")
p.add_argument("--out", required=True)
a = p.parse_args()
im = Image.open(os.path.expanduser(a.ref)).convert("RGB")
if a.crop:
    x, y, w, h = map(int, a.crop.split(",")); im = im.crop((x, y, x + w, y + h))
q = im.quantize(colors=a.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
pal = q.getpalette()[: a.colors * 3]
cols = []
for i in range(0, len(pal), 3):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in pal[i:i + 3]))
    r, g, b = colorsys.hsv_to_rgb(h, s * a.sat, v * a.val)
    cols.append((round(r * 255), round(g * 255), round(b * 255)))
for hx in filter(None, a.extra.split(",")):
    hx = hx.strip().lstrip("#"); cols.append(tuple(int(hx[i:i + 2], 16) for i in (0, 2, 4)))
cols = sorted(set(cols), key=lambda c: colorsys.rgb_to_hsv(*(x / 255 for x in c))[::-1])
out = Image.new("RGB", (len(cols), 1)); out.putdata(cols)
os.makedirs(os.path.dirname(os.path.expanduser(a.out)), exist_ok=True)
out.save(os.path.expanduser(a.out))
out.resize((len(cols) * 16, 16), Image.NEAREST).save(os.path.expanduser(a.out).replace(".png", "_muestra.png"))
print(len(cols), "colores ->", a.out)
