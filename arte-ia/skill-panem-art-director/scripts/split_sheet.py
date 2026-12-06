#!/usr/bin/env python3
"""Separa una hoja generada (con alfa) en piezas sueltas por componentes conexos (procesado, no dibujo).

  $PY -I split_sheet.py HOJA_art.png OUT_DIR prefijo [--min 40] [--scale 2] [--palette d9.png]
Cada pieza se recorta a su caja, se paletiza (opcional) y se amplia x scale (px de mundo).
Componentes cercanos (<= --join px) se unen para no partir un objeto en trozos.
"""
import argparse, os
import numpy as np
from PIL import Image
from scipy.ndimage import label, binary_dilation, find_objects

p = argparse.ArgumentParser()
p.add_argument("sheet"); p.add_argument("out"); p.add_argument("prefix")
p.add_argument("--min", type=int, default=40, help="area minima en px de arte")
p.add_argument("--join", type=int, default=2)
p.add_argument("--scale", type=int, default=2)
p.add_argument("--palette", default="")
a = p.parse_args()
im = Image.open(a.sheet).convert("RGBA")
if a.palette:
    pal = Image.open(os.path.expanduser(a.palette)).convert("RGB")
    flat = [c for px in pal.get_flattened_data() for c in px]
    pimg = Image.new("P", (1, 1)); pimg.putpalette(flat + flat[:3] * (256 - len(flat) // 3))
    alpha = im.getchannel("A")
    im = im.convert("RGB").quantize(palette=pimg, dither=Image.Dither.NONE).convert("RGBA"); im.putalpha(alpha)
A = np.array(im.getchannel("A")) > 0
lab, n = label(binary_dilation(A, iterations=a.join) if a.join > 0 else A)
os.makedirs(a.out, exist_ok=True)
pieces = []
for i, sl in enumerate(find_objects(lab), 1):
    m = (lab[sl] == i) & A[sl]
    if m.sum() < a.min:
        continue
    crop = np.array(im)[sl].copy(); crop[..., 3] = np.where(m, crop[..., 3], 0)
    pieces.append((sl[0].start, sl[1].start, Image.fromarray(crop)))
pieces.sort(key=lambda t: (t[0] // 24, t[1]))  # filas y luego columnas
for k, (_, _, pc) in enumerate(pieces):
    bb = pc.getchannel("A").getbbox(); pc = pc.crop(bb)
    if a.scale > 1:
        pc = pc.resize((pc.width * a.scale, pc.height * a.scale), Image.NEAREST)
    dst = os.path.join(a.out, f"{a.prefix}_{k:02d}.png"); pc.save(dst, optimize=True)
    print(dst, pc.size)
