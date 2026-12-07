#!/usr/bin/env python3
"""Corta una hoja generada en una rejilla de FILAS x COLUMNAS y recorta cada celda a su contenido (solo procesa).
Pensado para hojas de marcha guiadas por ControlNet (las figuras caen en la rejilla de la guia).

  $PY -I cortar_rejilla.py HOJA.png SALIDA_DIR --filas 4 --columnas 4 [--nombres frente,espalda,derecha,izquierda]
Salida: SALIDA_DIR/<nombre_fila>_<columna>.png (RGBA recortado; sin contenido -> se avisa).
"""
import argparse, os
from PIL import Image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("hoja"); ap.add_argument("salida")
    ap.add_argument("--filas", type=int, default=4); ap.add_argument("--columnas", type=int, default=4)
    ap.add_argument("--nombres", default="frente,espalda,derecha,izquierda")
    a = ap.parse_args()
    im = Image.open(os.path.expanduser(a.hoja)).convert("RGBA")
    nombres = a.nombres.split(",")
    os.makedirs(a.salida, exist_ok=True)
    cw, ch = im.width / a.columnas, im.height / a.filas
    for f in range(a.filas):
        for c in range(a.columnas):
            celda = im.crop((round(c * cw), round(f * ch), round((c + 1) * cw), round((f + 1) * ch)))
            bb = celda.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
            n = f"{nombres[f] if f < len(nombres) else f}_{c}.png"
            if not bb:
                print("AVISO vacia:", n); continue
            celda.crop(bb).save(os.path.join(a.salida, n))
    print("cortada en", a.salida)


if __name__ == "__main__":
    main()
