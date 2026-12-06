"""Arte de interfaz a partir de las láminas del propietario (UI-*, MENU, EDITOR).

Uso: python3 -I scripts/py/arte_ui.py RUTA/Panem-para-Claude
Salida: public/arte/ui/*.png + manifiesto.json

- emblema: laureles con el Capitolio de la cabecera de los paneles.
- banderin: banderín granate con espiga de la esquina de los paneles.
- titulo_fondo: MENU.png con los botones pintados borrados (los botones reales los pone la UI).
"""
import json, os, sys
from PIL import Image
import numpy as np

REF = sys.argv[1] if len(sys.argv) > 1 else '../ref/Panem-para-Claude'
OUT = 'public/arte/ui'
os.makedirs(OUT, exist_ok=True)
cap = f'{REF}/01-Primer-capitulo'
man = {}

def guardar(nombre, im, **meta):
    im.save(f'{OUT}/{nombre}.png', optimize=True)
    man[nombre] = {'w': im.width, 'h': im.height, **meta}

def sin_fondo_oscuro(im, umbral=62):
    """Quita el fondo oscuro del panel: transparente donde el brillo es bajo y poco saturado."""
    a = np.asarray(im.convert('RGB')).astype(int)
    lum = a.max(2)
    sat = a.max(2) - a.min(2)
    alfa = np.where((lum < umbral) & (sat < 60), 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([a.astype(np.uint8), alfa]), 'RGBA')

tienda = Image.open(f'{cap}/UI-tienda-diario-reputacion.png').convert('RGB')
guardar('emblema', sin_fondo_oscuro(tienda.crop((60, 14, 212, 72))))
guardar('banderin', sin_fondo_oscuro(tienda.crop((664, 2, 722, 82)), 40))

# ---- fondo del título: borrar los botones pintados con el degradado del panel de cada fila
menu = Image.open(f'{cap}/MENU.png').convert('RGB')
a = np.asarray(menu).copy()
y0, y1, x0, x1 = 384, 784, 58, 466
for y in range(y0, y1):
    izq = a[y, 20:50].mean(0)
    a[y, x0:x1] = izq.astype(np.uint8)
# un poco de grano para que no quede liso (como el resto del panel)
rng = np.random.default_rng(7)
ruido = rng.integers(-3, 4, size=(y1 - y0, x1 - x0, 1))
a[y0:y1, x0:x1] = np.clip(a[y0:y1, x0:x1].astype(int) + ruido, 0, 255).astype(np.uint8)
guardar('titulo_fondo', Image.fromarray(a, 'RGB').resize((1280, 720), Image.LANCZOS),
        botones={'x': x0 / menu.width, 'y': y0 / menu.height, 'w': (x1 - x0) / menu.width, 'h': (y1 - y0) / menu.height})

with open(f'{OUT}/manifiesto.json', 'w') as fh:
    json.dump(man, fh, indent=1)
print('ok', list(man))
