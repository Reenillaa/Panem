#!/usr/bin/env python3
"""Vista previa compuesta de piezas generadas, a escala del motor de Panem (procesado, no dibujo).

  $PY -I build_preview.py escena.json salida_dir
escena.json:
  {"suelo": "ruta.png", "piezas": [{"img": "ruta.png", "x": 3, "y": 6, "dx": 0, "dy": 0}, ...],
   "comparar": [["antes.png", "despues.png", "etiqueta"], ...]}
x, y en casillas (40 px): la pieza apoya su borde inferior en la fila y y su borde izquierdo en la columna x.
Las piezas se ordenan por su pie (y) como en el motor. Genera preview.png (960x540), preview_x2.png,
comparacion.png e index.html.
"""
import json, os, sys
from PIL import Image, ImageDraw

T = 40
cfg = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
W, H = 960, 540
scene = Image.new("RGBA", (W, H), (0, 0, 0, 255))
suelo = Image.open(os.path.expanduser(cfg["suelo"])).convert("RGBA")
# el suelo es una pieza grande; se repite en espejo para cubrir la vista sin costuras duras
for j in range(0, H, suelo.height):
    for i in range(0, W, suelo.width):
        s = suelo
        if (i // suelo.width) % 2: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        if (j // suelo.height) % 2: s = s.transpose(Image.FLIP_TOP_BOTTOM)
        scene.alpha_composite(s, (i, j))
items = []
for p in cfg["piezas"]:
    im = Image.open(os.path.expanduser(p["img"])).convert("RGBA")
    if "frame" in p:  # hoja de sprites: x0,y0,w,h
        x0, y0, fw, fh = p["frame"]; im = im.crop((x0, y0, x0 + fw, y0 + fh))
    px = int(p["x"] * T + p.get("dx", 0))
    py = int(p["y"] * T + p.get("dy", 0)) - im.height
    items.append((py + im.height, px, py, im))
for _, px, py, im in sorted(items, key=lambda t: t[0]):
    scene.alpha_composite(im, (px, py))
scene.save(os.path.join(out, "preview.png"), optimize=True)
scene.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(out, "preview_x2.png"), optimize=True)
grid = scene.copy(); d = ImageDraw.Draw(grid)
for x in range(0, W, T): d.line([(x, 0), (x, H)], fill=(255, 255, 255, 60))
for y in range(0, H, T): d.line([(0, y), (W, y)], fill=(255, 255, 255, 60))
grid.save(os.path.join(out, "preview_rejilla.png"), optimize=True)

comp = cfg.get("comparar", [])
if comp:
    ims = [(Image.open(os.path.expanduser(a)).convert("RGBA"), Image.open(os.path.expanduser(b)).convert("RGBA"), t) for a, b, t in comp]
    cw = sum(max(a.width, b.width) + 24 for a, b, _ in ims) + 24
    ch = max(a.height + b.height for a, b, _ in ims) + 90
    sheet = Image.new("RGBA", (cw, ch), (34, 30, 28, 255)); d = ImageDraw.Draw(sheet)
    x = 24
    d.text((6, 30), "antes", fill=(220, 200, 160, 255)); d.text((6, ch - 20), "IA", fill=(220, 200, 160, 255))
    for a, b, t in ims:
        d.text((x, 6), t, fill=(240, 220, 180, 255))
        sheet.alpha_composite(a, (x, 24)); sheet.alpha_composite(b, (x, 24 + a.height + 30))
        x += max(a.width, b.width) + 24
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    sheet.save(os.path.join(out, "comparacion.png"), optimize=True)

open(os.path.join(out, "index.html"), "w").write("""<!DOCTYPE html><html lang="es"><meta charset="utf-8">
<title>Panem · vista previa de arte</title>
<style>body{background:#1b1715;color:#e8dcc4;font:15px Georgia,serif;margin:24px}img{image-rendering:pixelated;max-width:100%;border:1px solid #5a4a3a}
h2{font-weight:normal;color:#e0b860}p{max-width:70ch}</style>
<h1>Distrito 9 · muestra de validación</h1>
<p>Escena a resolución interna del juego (960×540, casillas de 40 px), ampliada ×2 como en pantalla.
Todas las piezas, salvo el A1 de referencia, están generadas con IA en ComfyUI local.</p>
<h2>En el juego (×2)</h2><img src="preview_x2.png">
<h2>Con rejilla de casillas</h2><img src="preview_rejilla.png">
<h2>Antes (arte por código) / después (IA)</h2><img src="comparacion.png">
</html>""")
print("ok ->", out)
