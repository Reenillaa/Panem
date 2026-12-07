#!/usr/bin/env python3
"""Monta una hoja de personaje para el motor de Panem a partir de fotogramas GENERADOS (solo procesa).

  $PY -I montar_hoja.py NOMBRE --frente a.png [b.png c.png d.png] --izquierda ... --espalda ...
        [--derecha ...] [--frame 48x64] [--escala 1] [--ms 100] [--juego ~/Panem] [--simular]

- 4 direcciones x 4 fotogramas (reposo + marcha), en una fila, en el orden que espera el motor:
  frente 0-3, izquierda 4-7, derecha 8-11, espalda 12-15 (tags <dir>_reposo / <dir>_andar).
- Si falta --derecha se refleja la izquierda (y al reves). Si una direccion trae menos de 4 fotogramas,
  se repiten los que haya (marcha provisional: se avisa).
- Cada fotograma se recorta, se amplia x escala (nearest) y se apoya con los pies en el borde inferior,
  centrado; el ancla es el centro de los pies (como export-sprites.ts).
Salida: public/sprites/NOMBRE.png + NOMBRE.json, y ~/PanemArte/integracion/hoja_NOMBRE.png (x4 para revisar).
No usar nombres que existan en assets/sprites/*/*.aseprite (export-sprites los sobrescribiria).
"""
import argparse, glob, json, os, sys
from PIL import Image, ImageOps

H = os.path.expanduser
DIRS = ["frente", "izquierda", "derecha", "espalda"]


def limpiar_pies(im, n):
    """Las guias traen una sombra clara bajo los pies: se borra lo claro de las ultimas n filas (botas oscuras quedan)."""
    px = im.load()
    for y in range(max(0, im.height - n), im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r * 299 + g * 587 + b * 114) / 1000 > 140:
                px[x, y] = (0, 0, 0, 0)
    return im


def cargar(p, k, pies=0):
    im = Image.open(H(p)).convert("RGBA")
    if pies:
        im = limpiar_pies(im, pies)
    bb = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    im = im.crop(bb) if bb else im
    return im.resize((im.width * k, im.height * k), Image.NEAREST) if k > 1 else im


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("nombre")
    for d in DIRS:
        ap.add_argument(f"--{d}", nargs="+", default=[])
    ap.add_argument("--frame", default="auto", help="WxH o auto (el mayor fotograma, redondeado a par)")
    ap.add_argument("--escala", type=int, default=1)
    ap.add_argument("--ms", type=int, default=100)
    ap.add_argument("--juego", default=H("~/Panem"))
    ap.add_argument("--simular", action="store_true")
    ap.add_argument("--limpiar-pies", type=int, default=0, help="quita pixeles claros (sombras heredadas de la guia) en las N filas de abajo")
    a = ap.parse_args()
    choques = [p for p in glob.glob(os.path.join(H(a.juego), "assets/sprites/*/*.aseprite"))
               if os.path.splitext(os.path.basename(p))[0] == a.nombre]
    if choques:
        sys.exit(f"'{a.nombre}' ya existe como {choques[0]}: elige otro nombre")
    fr = {d: [cargar(p, a.escala, a.limpiar_pies) for p in getattr(a, d)] for d in DIRS}
    if not fr["derecha"] and fr["izquierda"]:
        fr["derecha"] = [ImageOps.mirror(i) for i in fr["izquierda"]]
    if not fr["izquierda"] and fr["derecha"]:
        fr["izquierda"] = [ImageOps.mirror(i) for i in fr["derecha"]]
    todos = [i for d in DIRS for i in fr[d]]
    if a.frame == "auto":
        fw = max(i.width for i in todos) + 1 & ~1; fh = max(i.height for i in todos) + 1 & ~1
    else:
        fw, fh = (int(v) for v in a.frame.split("x"))
    avisos = []
    for d in DIRS:
        if not fr[d]:
            sys.exit(f"falta la direccion {d}")
        if len(fr[d]) < 4:
            avisos.append(f"{d}: {len(fr[d])} fotograma(s); la marcha repite (provisional)")
            fr[d] = [fr[d][i % len(fr[d])] for i in range(4)]
        grandes = {f"{i.width}x{i.height}" for i in fr[d][:4] if i.width > fw or i.height > fh}
        if grandes:
            avisos.append(f"{d}: fotograma(s) {', '.join(sorted(grandes))} no caben en {fw}x{fh} (se recortan)")
    hoja = Image.new("RGBA", (fw * 16, fh), (0, 0, 0, 0))
    for di, d in enumerate(DIRS):
        for j, im in enumerate(fr[d][:4]):
            x0 = (di * 4 + j) * fw
            if im.width > fw or im.height > fh:   # recorte centrado conservando los pies
                l = max(0, (im.width - fw) // 2)
                im = im.crop((l, max(0, im.height - fh), l + min(fw, im.width), im.height))
            hoja.alpha_composite(im, (x0 + (fw - im.width) // 2, fh - im.height))
    meta = {"image": f"{a.nombre}.png", "frameW": fw, "frameH": fh, "anchorX": fw // 2, "anchorY": fh - 1,
            "frames": [a.ms] * 16,
            "tags": {f"{d}_{t}": ([i * 4, i * 4] if t == "reposo" else [i * 4, i * 4 + 3])
                     for i, d in enumerate(DIRS) for t in ("reposo", "andar")}}
    os.makedirs(H("~/PanemArte/integracion"), exist_ok=True)
    rev = H(f"~/PanemArte/integracion/hoja_{a.nombre}.png")
    fondo = Image.new("RGBA", hoja.size, (96, 92, 88, 255)); fondo.alpha_composite(hoja)
    fondo.resize((hoja.width * 4, hoja.height * 4), Image.NEAREST).save(rev)
    if not a.simular:
        out = os.path.join(H(a.juego), "public", "sprites")
        hoja.save(os.path.join(out, f"{a.nombre}.png"), optimize=True)
        json.dump(meta, open(os.path.join(out, f"{a.nombre}.json"), "w"), indent=2)
        print("hoja:", os.path.join(out, f"{a.nombre}.png"))
    print(f"fotograma {fw}x{fh}; revision:", rev)
    for x in avisos:
        print("AVISO:", x)


if __name__ == "__main__":
    main()
