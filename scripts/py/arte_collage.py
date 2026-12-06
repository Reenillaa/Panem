"""Kit de arte del Distrito 12 con el aspecto de la fila 1 de D12-collage.png (lámina del propietario).

Uso: python3 -I scripts/py/arte_collage.py RUTA/Panem-para-Claude
Salida: public/arte/d12c/*.png + manifiesto.json

La lámina está a la misma escala que el juego (el A1 mide ~64 px) y su píxel de arte es de 2 px.
Las viñetas vienen cortadas por los marcos y con personajes encima, así que no se recortan: se dibuja
cada pieza píxel a píxel en la rejilla de arte con las RAMPAS medidas en la lámina (teja terracota,
pizarra, revoque gris, piedra, adoquín gris lavanda, madera, revoque oliva, hierba, copas amarillas y
naranjas, carbón) y las mismas reglas: contorno casi negro, luz arriba a la izquierda, tejas redondeadas
con sombra, arcos de piedra clara, ventanas cálidas encendidas. Todo se amplía x2 sin suavizar; solo
el texto de los letreros se escribe a resolución de juego, como en la lámina.
"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np

REF = sys.argv[1] if len(sys.argv) > 1 else '../ref/Panem-para-Claude'
OUT = 'public/arte/d12c'
os.makedirs(OUT, exist_ok=True)
FUENTE = 'node_modules/@fontsource/alegreya/files/alegreya-latin-700-normal.woff'
man = {}
T = 20  # una casilla del juego = 20 píxeles de arte

# ---------------------------------------------------------------- rampas (oscuro → claro), medidas en la lámina
O = (30, 24, 26)                                                     # contorno
TEJA = [(52, 34, 32), (96, 58, 48), (132, 76, 58), (156, 92, 66), (176, 106, 74), (198, 128, 88)]
PIZARRA = [(32, 28, 32), (52, 48, 56), (70, 66, 74), (88, 84, 92), (110, 104, 110), (140, 132, 132)]
GRIS = [(46, 42, 48), (70, 66, 74), (90, 86, 94), (104, 100, 108), (118, 114, 120), (146, 142, 146)]
CLARA = [(58, 54, 58), (100, 96, 100), (134, 130, 132), (160, 156, 156), (184, 180, 178), (212, 208, 204)]
PIEDRA = [(54, 44, 40), (86, 74, 66), (112, 98, 86), (134, 118, 102), (154, 138, 118), (182, 166, 142)]
ADOQ = [(60, 52, 58), (88, 80, 86), (108, 100, 106), (124, 116, 120), (140, 132, 134), (166, 158, 156)]
MADERA = [(34, 22, 20), (58, 38, 30), (80, 54, 40), (102, 70, 48), (124, 88, 60), (152, 112, 74)]
VERDE = [(46, 48, 30), (72, 76, 44), (94, 98, 58), (110, 114, 68), (126, 130, 80), (150, 152, 98)]
OCRE = [(60, 46, 32), (98, 76, 50), (128, 100, 64), (150, 120, 78), (170, 140, 92), (196, 168, 116)]
HIERBA = [(44, 48, 24), (70, 76, 32), (98, 104, 40), (124, 128, 50), (148, 148, 58), (176, 168, 68), (204, 190, 80)]
H_AMAR = [(50, 44, 23), (95, 83, 28), (132, 114, 32), (170, 146, 38), (202, 172, 46), (230, 200, 64)]
H_NAR = [(49, 36, 27), (117, 81, 38), (164, 115, 43), (196, 140, 48), (222, 166, 60), (242, 194, 88)]
H_VERDE = [(34, 40, 24), (58, 68, 30), (86, 96, 38), (114, 122, 46), (142, 148, 56), (172, 172, 72)]
CARBON = [(22, 20, 24), (36, 34, 38), (50, 46, 52), (66, 60, 64), (88, 80, 82), (122, 112, 106)]
HIERRO = [(28, 26, 30), (46, 44, 50), (68, 66, 72), (96, 94, 100), (130, 128, 132)]
LUZ = [(132, 64, 22), (206, 116, 38), (242, 166, 56), (252, 208, 104), (255, 238, 176)]
POSTIGO = [(30, 40, 30), (48, 66, 46), (66, 90, 60), (86, 112, 74)]

def osc(c, k=0.72): return tuple(int(v * k) for v in c[:3])

# ---------------------------------------------------------------- lienzo en rejilla de arte
class L:
    def __init__(s, w, h, envolver=False):
        s.w, s.h, s.env = w, h, envolver
        s.a = np.zeros((h, w, 4), np.uint8)
        s.luces = []                                                  # (x, y, radio) en px de arte
    def p(s, x, y, c, a=255):
        x, y = int(x), int(y)
        if s.env: x %= s.w; y %= s.h
        if 0 <= x < s.w and 0 <= y < s.h: s.a[y, x] = (*c[:3], a)
    def r(s, x, y, w, h, c):
        for j in range(int(y), int(y + h)):
            for i in range(int(x), int(x + w)): s.p(i, j, c)
    def hl(s, x, y, w, c): s.r(x, y, w, 1, c)
    def vl(s, x, y, h, c): s.r(x, y, 1, h, c)
    def pegar(s, o, x, y):
        s.luces += [(lx + x, ly + y, r) for (lx, ly, r) in o.luces]
        for j in range(o.h):
            for i in range(o.w):
                if o.a[j, i, 3]: s.p(x + i, y + j, o.a[j, i])
    def sombrear(s, x, y, w, h, k=0.7):
        for j in range(y, y + h):
            for i in range(x, x + w):
                if 0 <= i < s.w and 0 <= j < s.h and s.a[j, i, 3]: s.a[j, i, :3] = (s.a[j, i, :3] * k).astype(np.uint8)
    def contorno(s, c=O):
        """Contorno exterior de 1 píxel alrededor de lo opaco."""
        m = s.a[:, :, 3] > 0
        b = np.zeros_like(m)
        b[1:, :] |= m[:-1, :]; b[:-1, :] |= m[1:, :]; b[:, 1:] |= m[:, :-1]; b[:, :-1] |= m[:, 1:]
        b &= ~m
        s.a[b] = (*c, 255)
    def img(s, escala=2):
        return Image.fromarray(s.a, 'RGBA').resize((s.w * escala, s.h * escala), Image.NEAREST)

def guardar(nombre, lz, letrero=None, **meta):
    im = lz.img()
    if letrero: letrero(im)
    im.save(f'{OUT}/{nombre}.png', optimize=True)
    man[nombre] = {'w': im.width, 'h': im.height, **meta}
    if lz.luces: man[nombre]['luces'] = [[int(x * 2), int(y * 2), int(r * 2)] for (x, y, r) in lz.luces]

def disco(lz, cx, cy, r, ramp, luz=(-1, -1)):
    """Bola sombreada (copas, lana) con luz arriba-izquierda y borde oscuro en la sombra."""
    n = math.hypot(*luz)
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            d = math.hypot(x - cx, y - cy)
            if d > r: continue
            t = ((x - cx) * luz[0] + (y - cy) * luz[1]) / (max(r, 1) * n)
            if d > r - 1 and t < 0.2: c = ramp[0]
            elif t > 0.5: c = ramp[-1]
            elif t > 0.1: c = ramp[-2]
            elif t > -0.35: c = ramp[-3]
            else: c = ramp[-4]
            lz.p(x, y, c)

# ---------------------------------------------------------------- materiales
def adoquines(lz, x0, y0, w, h, ramp=ADOQ, semilla=3, musgo=0.0):
    """Adoquín rectangular en hileras al tresbolillo (gris lavanda de la lámina)."""
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, ramp[0])
    y, fila = y0, 0
    while y < y0 + h:
        hh = 5; x = x0 - (fila % 2) * 4
        while x < x0 + w:
            ww = 8 if x + 8 <= x0 + w or lz.env else x0 + w - x
            b = int(g.integers(2, 5))
            for j in range(hh - 1):
                for i in range(ww - 1):
                    if (i in (0, ww - 2)) and (j in (0, hh - 2)): continue
                    c = ramp[b]
                    if j == 0: c = ramp[min(5, b + 1)]
                    elif j == hh - 2: c = ramp[b - 1]
                    elif i == 0 and g.random() < 0.6: c = ramp[min(5, b + 1)]
                    if j == 1 and i == 1: c = ramp[5]
                    lz.p(x + i, y + j, c)
            if musgo and g.random() < musgo:
                for k in range(int(g.integers(2, 5))): lz.p(x + ww - 1, y + k, HIERBA[int(g.integers(2, 4))])
            x += ww
        y += hh; fila += 1

def mamposteria(lz, x0, y0, w, h, ramp=PIEDRA, semilla=5, junta=None):
    """Piedra irregular con junta oscura; cada piedra con brillo arriba-izquierda y sombra abajo."""
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, junta or ramp[0])
    y = y0
    while y < y0 + h:
        hh = int(g.integers(5, 7)); x = x0 - int(g.integers(0, 5))
        while x < x0 + w:
            ww = int(g.integers(6, 12)); b = int(g.integers(2, 5))
            for j in range(hh - 1):
                for i in range(ww - 1):
                    px, py = x + i, y + j
                    if not (x0 <= px < x0 + w and y0 <= py < y0 + h): continue
                    if (i in (0, ww - 2)) and (j in (0, hh - 2)): continue
                    c = ramp[b]
                    if j == 0 or (i == 0 and j < hh - 2): c = ramp[min(5, b + 1)]
                    if j == hh - 2 or i == ww - 2: c = ramp[b - 1]
                    lz.p(px, py, c)
            x += ww
        y += hh

def revoque(lz, x0, y0, w, h, ramp=GRIS, semilla=7, esquinas=True):
    """Muro enlucido con grano, desconchón con piedra a la vista y esquinas de sillar claro."""
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, ramp[3])
    for _ in range(w * h // 14):
        x, y = x0 + int(g.integers(0, w)), y0 + int(g.integers(0, h))
        lz.r(x, y, int(g.integers(1, 4)), 1, ramp[2] if g.random() < 0.7 else ramp[4])
    for _ in range(max(1, w * h // 1400)):
        ww, hh = int(g.integers(8, 14)), int(g.integers(6, 10))
        x, y = x0 + int(g.integers(6, max(7, w - ww - 6))), y0 + int(g.integers(h // 3, max(h // 3 + 1, h - hh - 4)))
        mamposteria(lz, x, y, ww, hh, PIEDRA, int(g.integers(999)), junta=ramp[1])
    if esquinas:
        for izq in (True, False):
            for k, y in enumerate(range(y0 + 2, y0 + h - 4, 6)):
                ww = 6 if k % 2 == 0 else 4
                xx = x0 if izq else x0 + w - ww
                lz.r(xx, y, ww, 5, CLARA[3]); lz.hl(xx, y, ww, CLARA[4]); lz.hl(xx, y + 4, ww, CLARA[1])
                lz.vl(xx + ww - 1 if izq else xx, y, 5, CLARA[1])

def tablas(lz, x0, y0, w, h, ramp=MADERA, vertical=True, paso=4):
    lz.r(x0, y0, w, h, ramp[3])
    for k in range(0, w if vertical else h, paso):
        if vertical: lz.vl(x0 + k, y0, h, ramp[1]); lz.vl(x0 + k + 1, y0, h, ramp[4])
        else: lz.hl(x0, y0 + k, w, ramp[1]); lz.hl(x0, y0 + k + 1, w, ramp[4])

def tejado(lz, x0, y0, w, h, ramp=TEJA, semilla=9):
    """Teja redondeada en hileras (la de arriba monta sobre la de abajo), cumbrera y alero oscuro."""
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, ramp[0])
    filas = list(range(y0 + 3, y0 + h - 3, 5))
    for n, y in reversed(list(enumerate(filas))):
        for x in range(x0 - (n % 2) * 4 - 4, x0 + w, 8):
            b = 2 if g.random() < 0.08 else int(g.integers(3, 5))
            for j in range(7):
                for i in range(8):
                    px, py = x + i, y + j
                    if not (x0 + 1 <= px < x0 + w - 1 and y0 + 2 <= py < y0 + h - 2): continue
                    if j == 6 and i in (0, 7): continue
                    if j == 6 or (j == 5 and i in (0, 7)): c = ramp[0]
                    elif j == 5 or i == 7: c = ramp[1]
                    elif j == 0: c = ramp[min(5, b + 1)]
                    elif i == 0: c = ramp[b - 1]
                    else: c = ramp[b]
                    if j == 1 and i == 2: c = ramp[5]
                    lz.p(px, py, c)
    lz.r(x0, y0, w, 4, ramp[1])                                        # cumbrera de caballetes redondos
    for x in range(x0 + 1, x0 + w - 1, 5):
        lz.r(x, y0, 4, 3, ramp[3]); lz.hl(x + 1, y0, 2, ramp[5]); lz.p(x + 3, y0 + 2, ramp[1])
    lz.hl(x0, y0 + 3, w, ramp[0])
    lz.hl(x0, y0 + h - 2, w, O); lz.hl(x0, y0 + h - 1, w, O)
    lz.vl(x0, y0, h, O); lz.vl(x0 + w - 1, y0, h, O); lz.hl(x0, y0, w, O)

def tejado_losas(lz, x0, y0, w, h, ramp=PIZARRA, semilla=9):
    """Pizarra en losetas rectangulares (Estación, caseta, Ayuntamiento)."""
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, ramp[0])
    for n, y in enumerate(range(y0 + 2, y0 + h - 2, 4)):
        for x in range(x0 - (n % 2) * 5, x0 + w, 10):
            b = int(g.integers(2, 5))
            for i in range(1, 10):
                for j in range(3):
                    if x0 + 1 <= x + i < x0 + w - 1: lz.p(x + i, y + j, ramp[min(5, b + 1)] if j == 0 else ramp[1] if i == 9 else ramp[b])
    lz.hl(x0, y0, w, O); lz.hl(x0, y0 + h - 1, w, O); lz.hl(x0, y0 + h - 2, w, O)
    lz.vl(x0, y0, h, O); lz.vl(x0 + w - 1, y0, h, O)

# ---------------------------------------------------------------- piezas de fachada
def ventana(lz, x, y, w=14, h=16, luz=True, postigos=False, jardinera=False, cols=2, filas=2):
    lz.hl(x - 2, y - 3, w + 4, O); lz.r(x - 2, y - 2, w + 4, 2, CLARA[3]); lz.hl(x - 2, y - 2, w + 4, CLARA[4])
    lz.r(x - 1, y, w + 2, h, O)
    lz.r(x, y, w, h, MADERA[3]); lz.hl(x, y, w, MADERA[4])
    pw, ph = (w - 2 - (cols - 1)) // cols, (h - 2 - (filas - 1)) // filas
    for cj in range(filas):
        for ci in range(cols):
            px, py = x + 1 + ci * (pw + 1), y + 1 + cj * (ph + 1)
            for j in range(ph):
                t = (cj * ph + j) / max(1, filas * ph - 1)
                c = (LUZ[4] if t < 0.12 else LUZ[3] if t < 0.5 else LUZ[2] if t < 0.85 else LUZ[1]) if luz else \
                    ((70, 74, 86) if j == 0 else (40, 42, 54))
                lz.hl(px, py + j, pw, c)
            if luz: lz.p(px, py, LUZ[4]); lz.p(px + 1, py, LUZ[4])
            else: lz.p(px + pw - 1, py + 1, (96, 100, 112))
    lz.r(x - 3, y + h, w + 6, 2, CLARA[4]); lz.hl(x - 3, y + h + 1, w + 6, CLARA[2]); lz.hl(x - 3, y + h + 2, w + 6, O)
    if luz: lz.luces.append((x + w / 2, y + h / 2, 22))
    if postigos:
        for px in (x - 7, x + w + 1):
            lz.r(px, y - 1, 6, h + 2, O); lz.r(px + 1, y, 4, h, POSTIGO[2])
            for k in range(y + 1, y + h, 3): lz.hl(px + 1, k, 4, POSTIGO[1])
            lz.vl(px + 1, y, h, POSTIGO[3])
    if jardinera:
        lz.r(x - 2, y + h + 3, w + 4, 5, O); lz.r(x - 1, y + h + 3, w + 2, 4, MADERA[3]); lz.hl(x - 1, y + h + 3, w + 2, MADERA[4])
        g = np.random.default_rng(x * 13 + y)
        for k in range(x - 2, x + w + 2):
            hh = int(g.integers(2, 5))
            for j in range(hh): lz.p(k, y + h + 2 - j, H_VERDE[2 + (j + k) % 3])
            if g.random() < 0.55: lz.p(k, y + h + 2 - hh, [(240, 196, 64), (230, 128, 52), (236, 210, 120)][int(g.integers(3))])

def puerta(lz, x, y, w=16, h=34, arco=True, ramp=MADERA):
    """Puerta de tablas; con arco de dovelas claras o con marco de madera y dintel."""
    r = w / 2
    cx, cy = x + w / 2 - 0.5, y + r
    if arco:
        for yy in range(int(y - 6), int(cy) + 1):
            for xx in range(x - 6, x + w + 6):
                d = math.hypot(xx - cx, yy - cy)
                if r - 0.5 <= d <= r + 4.5:
                    a = math.atan2(cy - yy, xx - cx) / math.pi * 7
                    junta = abs(a - round(a)) < 0.1 or d > r + 3.7
                    lz.p(xx, yy, O if junta else CLARA[4] if d < r + 1.5 else CLARA[3])
        for k, yy in enumerate(range(int(cy) + 1, y + h, 6)):
            ww = 5 if k % 2 == 0 else 4
            for xx in (x - ww, x + w):
                lz.r(xx, yy, ww, 6, O); lz.r(xx + (1 if xx > x else 0), yy + 1, ww - 1, 4, CLARA[3]); lz.hl(xx + (1 if xx > x else 0), yy + 1, ww - 1, CLARA[4])
        dentro = lambda xx, yy: yy >= cy or math.hypot(xx - cx, yy - cy) <= r - 1.2
    else:
        lz.r(x - 3, y - 4, w + 6, 4, O); lz.r(x - 2, y - 3, w + 4, 2, MADERA[3]); lz.hl(x - 2, y - 3, w + 4, MADERA[5])
        lz.r(x - 3, y, 3, h, O); lz.r(x + w, y, 3, h, O); lz.vl(x - 2, y, h, MADERA[4]); lz.vl(x + w + 1, y, h, MADERA[2])
        dentro = lambda xx, yy: True
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if arco and yy < cy and math.hypot(xx - cx, yy - cy) > r - 0.5: continue
            if not dentro(xx, yy) or xx in (x, x + w - 1) or yy == y:
                lz.p(xx, yy, O); continue
            k = (xx - x - 1) % 4
            lz.p(xx, yy, ramp[1] if k == 3 else ramp[4] if k == 0 else ramp[3])
    for yy in (y + 9 if arco else y + 5, y + h - 8):
        lz.hl(x + 1, yy, w - 2, HIERRO[1]); lz.hl(x + 1, yy + 1, w - 2, HIERRO[2])
        for xx in range(x + 2, x + w - 2, 4): lz.p(xx, yy, HIERRO[4])
    lz.r(x + w - 5, y + h // 2, 2, 3, (196, 162, 92)); lz.p(x + w - 5, y + h // 2, (236, 206, 140))
    lz.hl(x - 1, y + h, w + 2, CLARA[2])

def chimenea(lz, x, y, h=16):
    lz.r(x - 1, y, 12, h, O)
    mamposteria(lz, x, y + 3, 10, h - 3, PIEDRA, x * 7 + y, junta=PIEDRA[1])
    lz.r(x - 2, y, 14, 4, O); lz.r(x - 1, y + 1, 12, 2, CLARA[3]); lz.hl(x - 1, y + 1, 12, CLARA[4])

def farol_pared(lz, x, y):
    lz.luces.append((x + 8, y + 6, 34))
    lz.r(x, y + 3, 5, 2, O); lz.r(x + 4, y, 8, 12, O)
    lz.r(x + 5, y + 2, 6, 8, LUZ[3]); lz.r(x + 6, y + 3, 2, 3, LUZ[4]); lz.hl(x + 5, y + 9, 6, LUZ[1]); lz.hl(x + 3, y, 10, HIERRO[2])

# ---------------------------------------------------------------- casas de la Veta
ESTILOS = [
    dict(muro='gris', teja='teja', arco=True, postigos=False, jard=False),
    dict(muro='piedra', teja='teja', arco=True, postigos=True, jard=False),
    dict(muro='verde', teja='teja', arco=False, postigos=False, jard=True),
    dict(muro='gris', teja='pizarra', arco=False, postigos=False, jard=False),
    dict(muro='piedra', teja='teja', arco=False, postigos=False, jard=True),
    dict(muro='ocre', teja='pizarra', arco=True, postigos=True, jard=False),
]
H_CASA, TECHO, ALERO = 100, 6, 46      # alto total, inicio del tejado, fin del tejado (px de arte)

def muro(lz, tipo, x, y, w, h, s):
    if tipo == 'gris': revoque(lz, x, y, w, h, GRIS, s)
    elif tipo == 'verde': revoque(lz, x, y, w, h, VERDE, s)
    elif tipo == 'ocre': revoque(lz, x, y, w, h, OCRE, s)
    elif tipo == 'madera': tablas(lz, x, y, w, h, MADERA)
    else: mamposteria(lz, x, y, w, h, PIEDRA, s)

def fachada_base(lz, W, H, tipo, s):
    muro(lz, tipo, 1, ALERO - 2, W - 2, H - ALERO + 2, s)
    lz.vl(0, ALERO, H - ALERO, O); lz.vl(W - 1, ALERO, H - ALERO, O)
    lz.sombrear(1, ALERO, W - 2, 4, 0.6); lz.sombrear(1, ALERO + 4, W - 2, 2, 0.82)
    lz.r(1, H - 4, W - 2, 3, CLARA[1]); lz.hl(1, H - 4, W - 2, CLARA[3]); lz.hl(0, H - 1, W, O)

def casa(w_cas, puerta_col, estilo, semilla, luces=(True, True, False), chim=None, farol=None):
    W = w_cas * T; lz = L(W, H_CASA)
    e = ESTILOS[estilo % len(ESTILOS)]
    fachada_base(lz, W, H_CASA, e['muro'], semilla)
    if chim is not None: chimenea(lz, chim * T + 5, 0, 18)
    (tejado if e['teja'] == 'teja' else tejado_losas)(lz, 0, TECHO + 6, W, ALERO - TECHO - 6, TEJA if e['teja'] == 'teja' else PIZARRA, semilla)
    if chim is not None:
        lz.r(chim * T + 4, TECHO + 4, 12, 6, O); mamposteria(lz, chim * T + 5, TECHO + 4, 10, 5, PIEDRA, semilla + 1, junta=PIEDRA[1])
    puerta(lz, puerta_col * T + 2, H_CASA - 39, 16, 35, e['arco'])
    huecos = [c for c in range(w_cas) if abs(c - puerta_col) >= 1]
    elegidos = huecos[::2] if len(huecos) > 3 else huecos
    for k, c in enumerate(elegidos[:3]):
        post = e['postigos'] and c * T - 4 >= 0 and c * T + 24 <= W
        ventana(lz, c * T + 3, ALERO + 10, 14, 17, luces[k % len(luces)], post, e['jard'])
    if farol is not None: farol_pared(lz, farol, ALERO + 8)
    return lz

# Solares de la Veta (mismas huellas que src/world/d12.ts): ancho, columna de puerta, chimenea
SOLARES = [(6, 3, 1), (5, 3, None), (6, 4, 1), (4, 1, None), (5, 1, 3), (4, 2, None), (5, 2, 1), (4, 2, None),
           (5, 1, None), (4, 1, 2), (5, 1, None), (6, 2, 4), (4, 1, None), (5, 3, 1), (4, 2, None)]
for k, (w, d, ch) in enumerate(SOLARES):
    luces = [(True, True, False), (True, False, True), (False, True, True)][k % 3]
    far = (d * T + 21) if k % 3 == 0 and d * T + 34 <= w * T else None
    guardar(f'casa{k}', casa(w, d, k, 300 + k * 17, luces, ch, far), casillas=w, puerta=d, chimenea=ch)

# ---------------------------------------------------------------- suelos sin costuras (64x64 de arte = 128 px)
def suelo_adoquin(nombre, ramp, semilla, musgo=0.0, lado=64):
    lz = L(lado, lado, envolver=True); adoquines(lz, 0, 0, lado, lado, ramp, semilla, musgo)
    guardar(nombre, lz, textura=True)

suelo_adoquin('suelo_adoquin', ADOQ, 11, 0.06)
suelo_adoquin('suelo_grava', [osc(c, 0.86) for c in ADOQ], 12, 0.18)
suelo_adoquin('suelo_losa', CLARA, 13, 0.0)

def suelo_hierba(nombre, ramp, semilla, flores=0, lado=64):
    g = np.random.default_rng(semilla); lz = L(lado, lado, envolver=True)
    lz.r(0, 0, lado, lado, ramp[2])
    for _ in range(lado * lado // 3):
        x, y = int(g.integers(lado)), int(g.integers(lado)); lz.p(x, y, ramp[int(g.integers(1, 4))])
    for _ in range(lado * lado // 9):
        x, y = int(g.integers(lado)), int(g.integers(lado)); b = int(g.integers(3, len(ramp)))
        lz.p(x, y, ramp[b]); lz.p(x, y + 1, ramp[b - 1]); lz.p(x, y + 2, ramp[1])
    for _ in range(flores):
        x, y = int(g.integers(lado)), int(g.integers(lado))
        f = [(244, 236, 210), (240, 204, 70), (232, 150, 150), (240, 170, 60)][int(g.integers(4))]
        lz.p(x, y, f); lz.p(x + 1, y, f); lz.p(x, y - 1, f); lz.p(x + 1, y + 1, osc(f, 0.7))
    guardar(nombre, lz, textura=True)

suelo_hierba('suelo_hierba', HIERBA, 21, 10)
suelo_hierba('suelo_pradera', HIERBA, 22, 26)
suelo_hierba('suelo_bosque', [osc(c, 0.6) for c in HIERBA], 23, 0)

def suelo_carbon(lado=64):
    g = np.random.default_rng(31); lz = L(lado, lado, envolver=True)
    lz.r(0, 0, lado, lado, CARBON[2])
    for _ in range(lado * lado // 4):
        x, y = int(g.integers(lado)), int(g.integers(lado)); b = int(g.integers(1, 5))
        lz.r(x, y, 2, 2, CARBON[b]); lz.p(x, y, CARBON[b + 1])
    for _ in range(40):
        x, y = int(g.integers(lado)), int(g.integers(lado)); lz.r(x, y, 3, 1, (40, 44, 58))
    guardar('suelo_carbon', lz, textura=True)
suelo_carbon()

def suelo_tierra(lado=64):
    g = np.random.default_rng(33); lz = L(lado, lado, envolver=True)
    lz.r(0, 0, lado, lado, OCRE[1])
    for _ in range(lado * lado // 4):
        x, y = int(g.integers(lado)), int(g.integers(lado)); lz.p(x, y, OCRE[int(g.integers(0, 3))])
    for _ in range(60):
        x, y = int(g.integers(lado)), int(g.integers(lado)); lz.r(x, y, 2, 2, ADOQ[2]); lz.p(x, y, ADOQ[4]); lz.p(x + 1, y + 1, ADOQ[0])
    guardar('suelo_tierra', lz, textura=True)
suelo_tierra()

# ---------------------------------------------------------------- objetos pequeños
def farola():
    lz = L(16, 56)
    lz.r(6, 16, 4, 35, HIERRO[1]); lz.vl(7, 16, 35, HIERRO[3]); lz.vl(9, 16, 35, HIERRO[0])
    lz.r(4, 50, 8, 5, HIERRO[1]); lz.hl(4, 50, 8, HIERRO[3]); lz.r(5, 26, 6, 2, HIERRO[2])
    lz.r(3, 5, 10, 11, HIERRO[1]); lz.r(4, 6, 8, 9, LUZ[2]); lz.r(5, 7, 4, 5, LUZ[3]); lz.r(5, 7, 2, 2, LUZ[4]); lz.hl(4, 14, 8, LUZ[1])
    lz.vl(8, 6, 9, HIERRO[1])
    lz.luces.append((8, 10, 40))
    lz.r(2, 3, 12, 2, HIERRO[2]); lz.r(4, 1, 8, 2, HIERRO[1]); lz.r(7, 0, 2, 1, HIERRO[2])
    lz.contorno()
    return lz
guardar('farola', farola())

def halo():
    lz = L(48, 48)
    for y in range(48):
        for x in range(48):
            d = math.hypot(x - 24, y - 24)
            if d < 23: lz.a[y, x] = (*LUZ[3], int(90 * (1 - d / 23) ** 1.6))
    return lz
guardar('halo', halo())

def barril():
    lz = L(16, 20)
    for y in range(2, 19):
        ab = 1 if 5 <= y <= 15 else 2
        lz.r(ab, y, 16 - 2 * ab, 1, MADERA[3])
        lz.p(ab, y, MADERA[1]); lz.p(15 - ab, y, MADERA[1]); lz.p(ab + 1, y, MADERA[4]); lz.p(ab + 2, y, MADERA[5])
        for k in (6, 9, 12): lz.p(k, y, MADERA[2])
    for y in (5, 14): lz.hl(1, y, 14, HIERRO[2]); lz.hl(1, y + 1, 14, HIERRO[1])
    lz.r(3, 1, 10, 3, MADERA[2]); lz.hl(4, 1, 8, MADERA[4]); lz.r(4, 2, 8, 1, MADERA[1])
    lz.contorno()
    return lz
guardar('barril', barril())

def caja(w=14, h=13):
    lz = L(w + 2, h + 2)
    lz.r(1, 1, w, h, MADERA[3])
    for y in range(1, h + 1, 4): lz.hl(1, y, w, MADERA[4]); lz.hl(1, y + 3, w, MADERA[1])
    lz.r(1, 1, 2, h, MADERA[2]); lz.r(w - 1, 1, 2, h, MADERA[2]); lz.hl(1, 1, w, MADERA[5])
    for k in range(w - 4): lz.p(3 + k, 1 + int(k * (h - 1) / (w - 4)), MADERA[2])
    lz.contorno()
    return lz
def cajas():
    lz = L(30, 28)
    lz.pegar(caja(14, 12), 0, 14); lz.pegar(caja(14, 12), 14, 14); lz.pegar(caja(12, 11), 6, 3)
    return lz
guardar('cajas', cajas()); guardar('caja', caja())

def saco(carbon=True):
    lz = L(16, 16)
    tela = [(86, 66, 46), (120, 96, 66), (150, 124, 88), (176, 150, 110)]
    for y in range(4, 15):
        ab = 1 if y > 6 else 2
        lz.r(ab, y, 16 - 2 * ab, 1, tela[2]); lz.p(ab, y, tela[1]); lz.p(15 - ab - 1, y, tela[0]); lz.p(ab + 1, y, tela[3])
    lz.hl(2, 14, 12, tela[0])
    if carbon:
        for (x, y) in [(4, 1), (7, 0), (10, 1), (6, 3), (9, 3)]: lz.r(x, y, 3, 3, CARBON[2]); lz.p(x, y, CARBON[5])
    else:
        lz.r(5, 1, 6, 4, tela[1]); lz.hl(4, 4, 8, tela[0])
    lz.contorno()
    return lz
guardar('saco', saco()); guardar('saco_grano', saco(False))

def monton_carbon(w=40, h=22, semilla=4):
    g = np.random.default_rng(semilla); lz = L(w, h)
    for _ in range(w * h // 3):
        x = int(g.normal(w / 2, w / 4.5)); y = int(g.uniform(0, h - 2))
        if not (1 <= x < w - 3): continue
        if y < (h - 3) * abs(x - w / 2) / (w / 2) + 1: continue
        b = int(g.integers(1, 4))
        lz.r(x, y, 3, 3, CARBON[b]); lz.p(x, y, CARBON[min(5, b + 3)]); lz.p(x + 1, y, CARBON[b + 2]); lz.p(x + 2, y + 2, CARBON[0])
    lz.contorno(); return lz
guardar('monton', monton_carbon())

def vagoneta(carga=True):
    lz = L(34, 28)
    lz.r(1, 10, 32, 12, MADERA[3])
    for x in range(1, 33, 6): lz.vl(x, 10, 12, MADERA[1]); lz.vl(x + 1, 10, 12, MADERA[4])
    lz.r(1, 10, 32, 2, HIERRO[2]); lz.hl(1, 10, 32, HIERRO[4]); lz.r(1, 20, 32, 2, HIERRO[1])
    for x in (2, 16, 30): lz.r(x, 10, 2, 12, HIERRO[2]); lz.p(x, 12, HIERRO[4]); lz.p(x, 18, HIERRO[4])
    if carga:
        g = np.random.default_rng(8)
        for i in range(2, 32, 2):
            hh = 3 + int(5 * math.sin(i / 32 * math.pi)) + int(g.integers(0, 2))
            lz.r(i, 10 - hh, 3, hh, CARBON[int(g.integers(1, 3))]); lz.p(i, 10 - hh, CARBON[5]); lz.p(i + 1, 11 - hh, CARBON[4])
    for wx in (5, 22):
        lz.r(wx, 21, 7, 6, HIERRO[1]); lz.r(wx + 1, 22, 5, 4, HIERRO[2]); lz.r(wx + 3, 23, 1, 2, HIERRO[4]); lz.p(wx + 1, 22, HIERRO[3])
    lz.contorno(); return lz
guardar('vagoneta', vagoneta()); guardar('vagoneta_vacia', vagoneta(False))

def balasto(lz, x0, y0, w, h, semilla):
    g = np.random.default_rng(semilla)
    lz.r(x0, y0, w, h, CARBON[2])
    for _ in range(w * h // 3):
        x, y = x0 + int(g.integers(w)), y0 + int(g.integers(h)); lz.p(x, y, CARBON[int(g.integers(3, 6))])

def via_h():
    """Vía vista desde arriba: balasto oscuro, traviesas de madera cada 7 px y dos carriles de acero."""
    lz = L(20, 16)
    balasto(lz, 0, 1, 20, 14, 61)
    for x in (2, 9, 16):
        lz.r(x, 1, 4, 14, MADERA[3]); lz.vl(x, 1, 14, MADERA[4]); lz.vl(x + 3, 1, 14, MADERA[1]); lz.hl(x, 14, 4, MADERA[0])
    for y in (4, 10): lz.r(0, y, 20, 2, HIERRO[3]); lz.hl(0, y, 20, HIERRO[4]); lz.hl(0, y + 2, 20, HIERRO[0])
    lz.hl(0, 0, 20, O); lz.hl(0, 15, 20, O)
    return lz
guardar('via_h', via_h())
def via_v():
    lz = L(18, 20)
    balasto(lz, 1, 0, 16, 20, 62)
    for y in (1, 8, 15):
        lz.r(1, y, 16, 4, MADERA[3]); lz.hl(1, y, 16, MADERA[4]); lz.hl(1, y + 3, 16, MADERA[1])
    for x in (4, 11): lz.r(x, 0, 2, 20, HIERRO[3]); lz.vl(x, 0, 20, HIERRO[4]); lz.vl(x + 2, 0, 20, HIERRO[0])
    lz.vl(0, 0, 20, O); lz.vl(17, 0, 20, O)
    return lz
guardar('via_v', via_v())

def valla():
    """Tramo de valla de madera de la Pradera: poste de punta redonda y dos travesaños."""
    lz = L(20, 22)
    for y in (7, 14):
        lz.hl(0, y - 1, 20, O); lz.r(0, y, 20, 3, MADERA[4]); lz.hl(0, y, 20, MADERA[5]); lz.hl(0, y + 2, 20, MADERA[2]); lz.hl(0, y + 3, 20, O)
    lz.r(1, 1, 6, 21, O); lz.r(2, 2, 4, 19, MADERA[3]); lz.vl(2, 2, 19, MADERA[5]); lz.vl(5, 2, 19, MADERA[1]); lz.hl(3, 1, 2, MADERA[5])
    return lz
guardar('valla', valla())

def valla_rota():
    lz = valla()
    lz.a[6:11, 8:, :] = 0                                              # travesaño de arriba arrancado
    for i in range(12): lz.r(8 + i, 14 + i // 3, 1, 3, MADERA[4 if i % 3 else 2])
    lz.a[13:18, 9:, :] = 0
    for i in range(10): lz.p(9 + i, 18 + (i > 5), MADERA[3]); lz.p(9 + i, 19 + (i > 5), O)
    return lz
guardar('valla_rota', valla_rota())

def tocon(alto=12):
    lz = L(22, alto + 10)
    for y in range(4, alto + 8):
        for x in range(3, 19):
            k = (x - 3) / 15
            c = MADERA[4] if k < 0.25 else MADERA[3] if k < 0.6 else MADERA[2]
            if (x * 3 + y) % 7 == 0: c = MADERA[1]
            lz.p(x, y, c)
    for (x, d) in [(1, 1), (19, 1), (6, 0), (15, 0)]: lz.r(x, alto + 6 - d, 3, 3 + d, MADERA[2])
    for y in range(1, 8):
        for x in range(3, 19):
            if ((x - 11) / 8) ** 2 + ((y - 4) / 3) ** 2 <= 1: lz.p(x, y, OCRE[4] if ((x - 11) ** 2 + (y - 4) ** 2 * 4) % 9 else OCRE[2])
    lz.contorno(); return lz
guardar('tocon', tocon())

def arbol(semilla, ramp=H_AMAR, alto=72, ancho=60):
    """Árbol de copa frondosa: grupos de hojas con luz arriba-izquierda, tronco con raíces."""
    g = np.random.default_rng(semilla); lz = L(ancho, alto)
    cx = ancho // 2
    copa_b = alto - 26
    for y in range(copa_b - 8, alto - 3):
        ab = 4 + (1 if y > alto - 9 else 0) + (2 if y > alto - 6 else 0)
        for x in range(cx - ab, cx + ab):
            k = (x - cx + ab) / (2 * ab)
            lz.p(x, y, MADERA[4] if k < 0.25 else MADERA[3] if k < 0.55 else MADERA[2] if k < 0.85 else MADERA[1])
    for i in range(5): lz.p(cx - 7 - i, alto - 4 + (i > 2), MADERA[2]); lz.p(cx + 6 + i, alto - 4 + (i > 2), MADERA[2])
    bolas = []
    for _ in range(32):
        a = g.uniform(0, 2 * math.pi); d = g.uniform(0, 1) ** 0.6
        bolas.append((cx + math.cos(a) * d * (ancho / 2 - 9), copa_b / 2 + 1 + math.sin(a) * d * (copa_b / 2 - 7), g.uniform(5, 8.5)))
    for (bx, by, r) in sorted(bolas, key=lambda b: b[1] - b[0] * 0.2):
        disco(lz, bx, by, r, ramp)
    lz.contorno(); return lz
guardar('arbol0', arbol(70, H_AMAR)); guardar('arbol1', arbol(71, H_NAR)); guardar('arbol2', arbol(72, H_VERDE))
guardar('arbol3', arbol(73, H_AMAR, 64, 52))
# fondo del bosque: copas más oscuras para que el borde del distrito se lea profundo
guardar('arbol4', arbol(74, [osc(c, 0.62) for c in H_VERDE])); guardar('arbol5', arbol(75, [osc(c, 0.7) for c in H_AMAR]))

def arbusto(semilla, ramp=H_VERDE, flores=None):
    g = np.random.default_rng(semilla); lz = L(28, 22)
    for _ in range(10): disco(lz, g.uniform(8, 20), g.uniform(8, 15), g.uniform(4, 6.5), ramp)
    if flores:
        for _ in range(9):
            x, y = int(g.integers(5, 23)), int(g.integers(4, 16))
            if lz.a[y, x, 3]: lz.p(x, y, flores); lz.p(x + 1, y, osc(flores, 0.75))
    lz.contorno(); return lz
guardar('arbusto0', arbusto(90)); guardar('arbusto1', arbusto(91, H_AMAR)); guardar('arbusto2', arbusto(92, H_VERDE, (236, 150, 150)))

def oveja():
    lz = L(26, 20)
    lana = [(150, 130, 110), (206, 188, 166), (226, 210, 190), (240, 228, 210), (250, 244, 232)]
    for (x, y, r) in [(9, 8, 5), (14, 7, 5.5), (19, 8, 4.5), (11, 11, 4.5), (17, 11, 4.5)]: disco(lz, x, y, r, lana)
    lz.r(2, 6, 6, 7, (92, 80, 74)); lz.r(3, 7, 4, 4, (120, 106, 98)); lz.p(3, 8, O); lz.r(1, 8, 1, 2, (92, 80, 74))
    lz.r(4, 5, 3, 2, lana[3])
    for x in (8, 11, 16, 19): lz.r(x, 15, 2, 4, (70, 60, 56)); lz.p(x, 15, (96, 84, 78))
    lz.contorno(); return lz
guardar('oveja', oveja())

def gato():
    lz = L(16, 14)
    pelo = [(150, 90, 50), (210, 140, 80), (236, 226, 210)]
    lz.r(3, 6, 10, 6, pelo[2]); lz.r(6, 6, 6, 3, pelo[1]); lz.r(2, 2, 7, 6, pelo[2]); lz.r(2, 2, 7, 2, pelo[1])
    lz.p(2, 1, pelo[1]); lz.p(8, 1, pelo[1]); lz.p(4, 4, O); lz.p(7, 4, O)
    for x in (4, 10): lz.r(x, 12, 2, 2, pelo[2])
    lz.r(13, 4, 2, 6, pelo[1]); lz.p(14, 3, pelo[1])
    lz.contorno(); return lz
guardar('gato', gato())

def tendedero():
    lz = L(64, 32)
    for x in (1, 59): lz.r(x, 2, 4, 30, MADERA[3]); lz.vl(x, 2, 30, MADERA[5]); lz.vl(x + 3, 2, 30, MADERA[1])
    cuerda = lambda x: 5 + int(4 * math.sin((x - 4) / 56 * math.pi))
    for x in range(5, 59): lz.p(x, cuerda(x), (196, 186, 160))
    for (x, c, w, h) in [(9, (78, 104, 70), 9, 14), (21, (176, 84, 62), 10, 12), (34, (220, 208, 180), 8, 15), (45, (84, 92, 128), 9, 11)]:
        y = cuerda(x + w // 2) + 1
        lz.r(x, y, w, h, c); lz.hl(x, y, w, tuple(min(255, int(v * 1.25)) for v in c)); lz.vl(x + w - 1, y, h, osc(c, 0.7))
        for k in range(x, x + w, 2): lz.p(k, y + h, osc(c, 0.7))
        lz.p(x + 1, y - 1, MADERA[4]); lz.p(x + w - 2, y - 1, MADERA[4])
    lz.contorno(); return lz
guardar('tendedero', tendedero())

def macetas():
    lz = L(22, 18); g = np.random.default_rng(5)
    for (x, f) in [(1, (240, 196, 64)), (11, (230, 128, 52))]:
        lz.r(x, 10, 9, 7, (150, 82, 56)); lz.hl(x, 10, 9, (186, 110, 76)); lz.r(x + 1, 16, 7, 1, (110, 60, 44))
        for _ in range(16): lz.p(x + int(g.integers(0, 9)), int(g.integers(1, 10)), H_VERDE[int(g.integers(2, 5))])
        for _ in range(7): lz.p(x + int(g.integers(1, 8)), int(g.integers(1, 7)), f)
    lz.contorno(); return lz
guardar('macetas', macetas())

def acera(w=20):
    """Bordillo de piedra clara delante de las fachadas (se pinta sobre el suelo)."""
    lz = L(w, 8)
    for x in range(0, w, 10):
        lz.r(x, 0, 10, 6, CLARA[3]); lz.hl(x, 0, 10, CLARA[4]); lz.vl(x + 9, 0, 6, CLARA[1]); lz.hl(x, 5, 10, CLARA[1])
    lz.hl(0, 6, w, O); lz.hl(0, 7, w, ADOQ[0])
    return lz
guardar('acera', acera())

# ---------------------------------------------------------------- letreros (texto a resolución de juego)
def fuente(px):
    try: return ImageFont.truetype(FUENTE, px)
    except OSError: return ImageFont.truetype('DejaVuSerif-Bold.ttf', px)

def tabla_letrero(w, h):
    lz = L(w, h)
    lz.r(0, 0, w, h, O); lz.r(1, 1, w - 2, h - 2, MADERA[2]); lz.r(2, 2, w - 4, h - 4, (214, 190, 146)); lz.hl(2, 2, w - 4, (236, 216, 176))
    lz.hl(2, h - 3, w - 4, (176, 150, 108))
    for (x, y) in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]: lz.p(x, y, MADERA[1])
    return lz

def icono(lz, tipo, x, y):
    if tipo == 'carbon':
        for (dx, dy) in [(0, 3), (5, 3), (2, 0)]: lz.r(x + dx, y + dy, 5, 4, CARBON[2]); lz.hl(x + dx, y + dy, 5, CARBON[4]); lz.p(x + dx, y + dy + 3, CARBON[0])
    elif tipo == 'pan':
        lz.r(x, y + 2, 11, 5, (196, 130, 60)); lz.hl(x + 1, y + 1, 9, (226, 168, 92)); lz.hl(x + 1, y + 6, 9, (120, 72, 36))
        for k in (3, 6, 9): lz.vl(x + k - 1, y + 2, 2, (150, 92, 44))
    elif tipo == 'cruz':
        lz.r(x + 3, y, 4, 9, (190, 40, 40)); lz.r(x, y + 3, 10, 3, (190, 40, 40)); lz.hl(x + 3, y, 4, (226, 90, 80))
    elif tipo == 'bolsa':
        lz.r(x + 1, y + 3, 9, 6, (150, 110, 60)); lz.r(x + 3, y + 1, 5, 2, (120, 86, 46)); lz.hl(x + 2, y + 3, 7, (186, 140, 80)); lz.p(x + 5, y + 6, (240, 200, 80))
    elif tipo == 'sello':
        lz.r(x, y, 10, 10, O); lz.r(x + 1, y + 1, 8, 8, (196, 156, 66)); lz.r(x + 3, y + 3, 4, 4, (110, 34, 40))
    elif tipo == 'tren':
        lz.r(x, y + 2, 11, 5, HIERRO[2]); lz.r(x + 7, y, 3, 2, HIERRO[2]); lz.r(x + 1, y + 7, 2, 2, O); lz.r(x + 7, y + 7, 2, 2, O); lz.r(x + 1, y + 3, 3, 2, LUZ[3])

def ancho_letrero(texto):
    return int(ImageDraw.Draw(Image.new('RGB', (1, 1))).textlength(texto, font=fuente(14)) / 2) + 24

def letrero(lz, x, y, w, h, tipo, texto):
    """Tabla con el icono en arte; devuelve la función que escribe el texto ya ampliado.
    El ancho se ajusta al texto y la tabla no se sale del edificio."""
    w = max(w, ancho_letrero(texto))
    x = max(2, min(lz.w - w - 2, x + (w - max(w, 0)) // 2))
    lz.pegar(tabla_letrero(w, h), x, y)
    icono(lz, tipo, x + 4, y + (h - 9) // 2)
    def escribir(im):
        d = ImageDraw.Draw(im); f = fuente(14)
        izq, der = (x + 16) * 2, (x + w - 3) * 2
        d.text(((izq + der) / 2, (y + h / 2) * 2 + 1), texto, font=f, fill=(46, 32, 24), anchor='mm')
    return escribir

# ---------------------------------------------------------------- edificios singulares (huellas de d12.ts)
def estacion_carbon():
    W, H = 8 * T, 4 * T + 20; lz = L(W, H)
    lz.r(2, 30, W - 4, H - 32, (34, 30, 36))
    mamposteria(lz, 2, 30, W - 4, 34, [osc(c, 0.55) for c in PIEDRA], 41, junta=(26, 22, 26))
    for (cx, w, h) in [(40, 56, 30), (114, 58, 34)]:
        lz.pegar(monton_carbon(w, h, cx), cx - w // 2, H - 8 - h)
    for x in (2, 52, 104, W - 8):
        lz.r(x, 24, 6, H - 26, O); lz.r(x + 1, 24, 4, H - 26, MADERA[3]); lz.vl(x + 1, 24, H - 26, MADERA[5]); lz.vl(x + 4, 24, H - 26, MADERA[1])
        lz.r(x - 1, H - 6, 8, 5, CLARA[2]); lz.hl(x - 1, H - 6, 8, CLARA[4]); lz.hl(x - 1, H - 1, 8, O)
    for x0 in (8, 58, 110):
        for i in range(12): lz.r(x0 + i, 38 - i, 2, 2, MADERA[2])
    lz.r(0, 22, W, 6, O); lz.r(1, 23, W - 2, 4, MADERA[3]); lz.hl(1, 23, W - 2, MADERA[5])
    tejado_losas(lz, 0, 0, W, 24, PIZARRA, 44)
    escribir = letrero(lz, W // 2 - 38, 5, 76, 15, 'carbon', 'Estación de Carbón')
    for x in (16, W - 28): farol_pared(lz, x, 32)
    lz.pegar(vagoneta(), 14, H - 30); lz.pegar(vagoneta(), 112, H - 30)
    lz.r(76, 30, 10, 3, MADERA[2]); lz.vl(80, 33, 26, HIERRO[3]); lz.r(78, 58, 5, 4, HIERRO[2])
    return lz, escribir
lz, esc = estacion_carbon(); guardar('estacion', lz, esc, casillas=8)

def toldo_rayas(lz, x0, y0, w, h, c1, c2):
    for x in range(x0, x0 + w):
        c = c1 if ((x - x0) // 6) % 2 == 0 else c2
        for y in range(y0, y0 + h):
            cc = tuple(min(255, int(v * 1.15)) for v in c) if y == y0 else osc(c, 0.8) if y >= y0 + h - 2 else c
            lz.p(x, y, cc)
        if (x - x0) % 6 in (1, 2, 3, 4): lz.p(x, y0 + h, osc(c, 0.8)); lz.p(x, y0 + h + 1, O)
        else: lz.p(x, y0 + h, O)
    lz.hl(x0, y0 - 1, w, O); lz.vl(x0, y0, h, O); lz.vl(x0 + w - 1, y0, h, O)

def escaparate(lz, x, y, w, h, genero):
    lz.luces.append((x + w / 2, y + h / 2, w * 0.8))
    lz.r(x - 1, y - 1, w + 2, h + 2, O)
    for j in range(h):
        t = j / h
        lz.hl(x, y + j, w, LUZ[3] if t < 0.25 else LUZ[2] if t < 0.7 else LUZ[1])
    lz.hl(x, y + h // 2, w, MADERA[2])
    for xx in range(x + 2, x + w - 6, 7):
        if genero == 'pan':
            lz.r(xx, y + h // 2 - 4, 6, 4, (186, 120, 56)); lz.hl(xx + 1, y + h // 2 - 4, 4, (226, 168, 92))
            lz.r(xx + 1, y + h - 5, 5, 4, (170, 104, 48)); lz.hl(xx + 1, y + h - 5, 5, (214, 150, 80))
        elif genero == 'botes':
            c = [(110, 150, 160), (200, 190, 170), (150, 70, 60)][(xx // 7) % 3]
            lz.r(xx + 1, y + h // 2 - 5, 3, 5, c); lz.r(xx + 3, y + h - 6, 3, 5, (200, 196, 180))
        else:
            c = [(110, 80, 50), (150, 60, 50), (90, 100, 80)][(xx // 7) % 3]
            lz.r(xx, y + h // 2 - 5, 5, 5, c); lz.r(xx + 1, y + h - 6, 5, 5, osc(c, 0.8))
    lz.r(x - 2, y + h, w + 4, 2, CLARA[3]); lz.hl(x - 2, y + h + 2, w + 4, O)

def tienda(W_cas, muro_t, toldo, tipo, texto, genero, semilla, teja=TEJA, puerta_x=None):
    W, H = W_cas * T, H_CASA; lz = L(W, H)
    fachada_base(lz, W, H, muro_t, semilla)
    (tejado if teja is TEJA else tejado_losas)(lz, 0, TECHO + 6, W, ALERO - TECHO - 6, teja, semilla)
    px = W - 21 if puerta_x is None else puerta_x
    ex0, ex1 = (6, px - 8) if px > W // 2 else (px + 24, W - 6)
    wl = max(56, ancho_letrero(texto)); escribir = letrero(lz, (ex0 + ex1) // 2 - wl // 2, ALERO + 1, wl, 14, tipo, texto)
    escaparate(lz, ex0, ALERO + 30, ex1 - ex0, 17, genero)
    if toldo: toldo_rayas(lz, ex0 - 3, ALERO + 18, ex1 - ex0 + 6, 7, *toldo)
    puerta(lz, px, H - 39, 16, 35, True)
    libre = (4, px - 8) if px > W // 2 or ex0 > px else (px + 24, W - 4)   # lado sin escaparate
    if ex0 > px: libre = (4, px - 8)
    if libre[1] - libre[0] >= 22:
        for k in range((libre[1] - libre[0]) // 30 or 1):
            ancho = (libre[1] - libre[0]) / max(1, (libre[1] - libre[0]) // 30)
            ventana(lz, int(libre[0] + k * ancho + ancho / 2 - 7), ALERO + 14, 14, 17, k % 2 == 0, True)
    return lz, escribir

lz, esc = tienda(6, 'piedra', [(232, 218, 190), (172, 58, 48)], 'pan', 'Panadería', 'pan', 51, puerta_x=1 * T + 2); guardar('panaderia', lz, esc, casillas=6, puerta=1)
lz, esc = tienda(5, 'gris', [(236, 236, 228), (110, 150, 162)], 'cruz', 'Clínica', 'botes', 52, puerta_x=2 * T + 2); guardar('clinica', lz, esc, casillas=5, puerta=2)
lz, esc = tienda(7, 'ocre', [(150, 46, 40), (112, 30, 32)], 'bolsa', 'Mercado Negro', 'trastos', 53, PIZARRA, puerta_x=3 * T + 2); guardar('hob', lz, esc, casillas=7, puerta=3)

def justicia():
    """Ayuntamiento del 12: piedra clara, columnas, frontón con sello, estandartes granates y escalinata."""
    W, H = 12 * T, 6 * T; lz = L(W, H)
    mamposteria(lz, 1, 50, W - 2, H - 50, CLARA, 61, junta=CLARA[1])
    lz.vl(0, 50, H - 50, O); lz.vl(W - 1, 50, H - 50, O)
    tejado_losas(lz, 0, 22, W, 30, PIZARRA, 62)
    lz.sombrear(1, 52, W - 2, 4, 0.66)
    for j in range(24):
        ww = 144 - j * 6
        if ww <= 4: break
        lz.r(W // 2 - ww // 2, 40 - j, ww, 1, CLARA[3] if j > 1 else CLARA[1])
        lz.p(W // 2 - ww // 2, 40 - j, O); lz.p(W // 2 + ww // 2 - 1, 40 - j, O)
    lz.hl(W // 2 - 74, 41, 148, O); lz.hl(W // 2 - 72, 40, 144, CLARA[4])
    icono(lz, 'sello', W // 2 - 5, 26)
    for x in range(26, W - 30, 32):
        lz.r(x - 1, 54, 12, H - 66, O); lz.r(x, 54, 10, H - 66, CLARA[3]); lz.vl(x + 1, 54, H - 66, CLARA[5]); lz.vl(x + 8, 54, H - 66, CLARA[1])
        for k in range(x + 3, x + 8, 2): lz.vl(k, 58, H - 72, CLARA[2])
        lz.r(x - 3, 52, 16, 4, CLARA[4]); lz.hl(x - 3, 55, 16, O); lz.r(x - 3, H - 14, 16, 4, CLARA[3]); lz.hl(x - 3, H - 14, 16, CLARA[5])
    for x in (8, W - 22):
        lz.r(x - 1, 58, 16, 36, O); lz.r(x, 59, 14, 34, (112, 32, 40)); lz.vl(x, 59, 34, (140, 46, 52)); lz.vl(x + 13, 59, 34, (74, 20, 28))
        lz.r(x + 6, 64, 2, 20, (222, 176, 76))
        for k in range(5): lz.p(x + 4, 66 + k * 4, (222, 176, 76)); lz.p(x + 9, 66 + k * 4, (222, 176, 76))
        for k in range(7): lz.hl(x + k, 93 + k // 2, 14 - 2 * k, (112, 32, 40))
        lz.hl(x - 2, 57, 18, HIERRO[2])
    for x in range(26, W - 30 - 32, 32):
        if abs(x + 20 - W // 2) > 26: ventana(lz, x + 14, 66, 12, 18, True, cols=2, filas=3)
    puerta(lz, W // 2 - 11, H - 50, 22, 38, True)
    for k in range(4):
        ww = 64 + k * 10
        lz.r(W // 2 - ww // 2, H - 12 + k * 3, ww, 3, CLARA[4] if k % 2 == 0 else CLARA[3]); lz.hl(W // 2 - ww // 2, H - 10 + k * 3, ww, CLARA[1])
    return lz
guardar('justicia', justicia(), casillas=12)

def caseta():
    W, H = 5 * T, H_CASA; lz = L(W, H)
    tablas(lz, 1, ALERO - 2, W - 2, H - ALERO + 2, MADERA)
    lz.vl(0, ALERO, H - ALERO, O); lz.vl(W - 1, ALERO, H - ALERO, O)
    tejado_losas(lz, 0, TECHO + 10, W, ALERO - TECHO - 10, PIZARRA, 71)
    lz.sombrear(1, ALERO, W - 2, 4, 0.62)
    ventana(lz, 10, ALERO + 14, 16, 14, True)
    puerta(lz, 2 * T + 2, H - 39, 16, 35, False)
    escribir = letrero(lz, W - 52, ALERO + 6, 48, 13, 'tren', 'Andén')
    lz.r(0, H - 4, W, 3, CLARA[1]); lz.hl(0, H - 1, W, O)
    return lz, escribir
lz, esc = caseta(); guardar('caseta', lz, esc, casillas=5, puerta=2)

def bocamina():
    W, H = 5 * T, 4 * T + 20; lz = L(W, H)
    for y in range(H):
        for x in range(W):
            d = abs(x - W / 2) / (W / 2)
            if y > 6 + d * d * 34:
                b = ((x * 7 + y * 13) // 5) % 4
                lz.p(x, y, CARBON[1 + b] if (x // 4 + y // 3) % 3 else PIEDRA[1 + b % 3])
    mamposteria(lz, 6, 20, W - 12, 26, [osc(c, 0.7) for c in PIEDRA], 3, junta=CARBON[0])
    lz.r(24, 36, 52, H - 36, O)
    for j in range(H - 40): lz.hl(28, 40 + j, 44, (8 + min(j, 10) * 2, 6 + min(j, 10), 8 + min(j, 10)))
    for x in (22, 72):
        lz.r(x, 32, 7, H - 32, O); lz.r(x + 1, 32, 5, H - 32, MADERA[3]); lz.vl(x + 1, 32, H - 32, MADERA[5]); lz.vl(x + 5, 32, H - 32, MADERA[1])
    lz.r(16, 28, 68, 7, O); lz.r(17, 29, 66, 5, MADERA[3]); lz.hl(17, 29, 66, MADERA[5]); lz.hl(17, 33, 66, MADERA[1])
    for x in (10, 80): farol_pared(lz, x, 38)
    lz.contorno()
    return lz
guardar('bocamina', bocamina(), casillas=5)

def tablon():
    lz = L(40, 40)
    for x in (4, 32): lz.r(x, 14, 4, 26, MADERA[3]); lz.vl(x, 14, 26, MADERA[5]); lz.vl(x + 3, 14, 26, MADERA[1])
    lz.r(0, 2, 40, 26, O); lz.r(1, 3, 38, 24, MADERA[3]); lz.r(3, 5, 34, 20, MADERA[2])
    g = np.random.default_rng(2)
    for (x, y, w, h) in [(5, 7, 10, 12), (17, 6, 9, 9), (27, 8, 8, 11), (17, 16, 9, 7)]:
        lz.r(x, y, w, h, (226, 214, 184)); lz.hl(x, y, w, (244, 236, 214))
        for k in range(y + 2, y + h - 1, 2): lz.hl(x + 1, k, w - 2 - int(g.integers(0, 3)), (120, 104, 86))
        lz.p(x + w // 2, y, (170, 40, 40))
    lz.contorno(); return lz
guardar('tablon', tablon())

with open(f'{OUT}/manifiesto.json', 'w') as fh: json.dump(man, fh, indent=1, sort_keys=True)
print('ok', len(man), 'piezas')

# =================================================================================================
# INTERIORES (filas 2-3 de la lámina): pared alta de 3 casillas, suelos de tablas o losas, muebles.
# Mismas medidas que las piezas procedurales de src/art/interiores.ts (la planta de cada sala no cambia).
# =================================================================================================
man_previo = len(man)
TABLA = [(46, 28, 24), (78, 48, 36), (104, 66, 46), (126, 82, 56), (146, 98, 66), (170, 120, 82)]   # suelo de tablas rojizo
CREMA = [(96, 84, 70), (140, 126, 104), (176, 160, 132), (198, 184, 156), (216, 204, 178), (236, 226, 204)]
LANA = [(40, 50, 40), (66, 84, 58), (96, 116, 70), (150, 132, 66), (192, 168, 84), (220, 200, 120)]          # manta de cuadros

def pared_int(tipo, semilla):
    W, H = 20, 60; lz = L(W, H, envolver=True)
    if tipo == 'madera':
        for x in range(W):
            k = x % 5
            for y in range(H):
                c = MADERA[1] if k == 4 else MADERA[4] if k == 0 else MADERA[3] if (x // 5) % 2 else MADERA[2]
                lz.p(x, y, c)
        g = np.random.default_rng(semilla)
        for _ in range(4): lz.p(int(g.integers(W)), int(g.integers(14, H - 10)), MADERA[0])          # nudos
        lz.r(0, 26, W, 3, MADERA[1]); lz.hl(0, 26, W, MADERA[4])                                     # listón
    elif tipo in ('piedra', 'mina'):
        ramp = GRIS if tipo == 'piedra' else [osc(c, 0.6) for c in PIEDRA]
        mamposteria(lz, 0, 0, W, H, ramp, semilla, junta=ramp[0])
    else:
        lz.r(0, 0, W, H, CREMA[3])
        g = np.random.default_rng(semilla)
        for _ in range(60): lz.r(int(g.integers(W)), int(g.integers(H)), 2, 1, CREMA[2] if g.random() < 0.7 else CREMA[4])
        tablas(lz, 0, 36, W, H - 36, MADERA); lz.hl(0, 35, W, MADERA[5]); lz.hl(0, 34, W, MADERA[1])  # friso de madera
    if tipo != 'mina':
        lz.r(0, 0, W, 6, MADERA[1]); lz.hl(0, 5, W, MADERA[3]); lz.hl(0, 0, W, O)                      # viga del techo
        for x in range(0, W, 10): lz.r(x + 4, 0, 3, 6, MADERA[2])
        lz.r(0, H - 6, W, 5, MADERA[2]); lz.hl(0, H - 6, W, MADERA[4]); lz.hl(0, H - 1, W, O)           # rodapié
    lz.sombrear(0, 0, W, 10, 0.7)
    return lz

def suelo_int(tipo, lado=64):
    lz = L(lado, lado, envolver=True); g = np.random.default_rng(len(tipo) * 17)
    if tipo == 'madera':
        for n, y in enumerate(range(0, lado, 6)):
            x = -(n * 23) % 32
            while x < lado + 32:
                ww = int(g.integers(20, 34)); b = int(g.integers(2, 5))
                lz.r(x, y, ww, 6, TABLA[b]); lz.hl(x, y, ww, TABLA[min(5, b + 1)]); lz.hl(x, y + 5, ww, TABLA[0]); lz.vl(x, y, 6, TABLA[0])
                lz.p(x + 2, y + 2, TABLA[1]); lz.p(x + ww - 3, y + 2, TABLA[1])
                for _ in range(2): lz.hl(x + int(g.integers(3, max(4, ww - 6))), y + int(g.integers(2, 4)), 3, TABLA[b - 1])
                x += ww
    elif tipo == 'losa':
        adoquines(lz, 0, 0, lado, lado, [(70, 66, 70), (98, 94, 98), (116, 112, 116), (130, 126, 128), (146, 142, 142), (170, 166, 164)], 77)
    else:
        lz.r(0, 0, lado, lado, CARBON[2])
        for _ in range(lado * lado // 3):
            x, y = int(g.integers(lado)), int(g.integers(lado)); b = int(g.integers(1, 5)); lz.r(x, y, 2, 2, CARBON[b]); lz.p(x, y, CARBON[b + 1])
    return lz

for t in ('madera', 'piedra', 'revoque', 'mina'): guardar(f'in_pared_{t}', pared_int(t, 5 + len(t)), textura=True)
for t in ('madera', 'losa', 'roca'): guardar(f'in_suelo_{t}', suelo_int(t), textura=True)

def lado_int(tipo):
    """Canto del muro lateral visto desde arriba (marco de la sala)."""
    lz = L(8, 20)
    c = MADERA if tipo == 'madera' else GRIS if tipo in ('piedra', 'revoque') else [osc(x, 0.6) for x in PIEDRA]
    lz.r(0, 0, 8, 20, c[2]); lz.vl(0, 0, 20, O); lz.vl(7, 0, 20, O); lz.vl(1, 0, 20, c[4]); lz.vl(6, 0, 20, c[1])
    for y in (0, 10): lz.hl(1, y, 6, c[1])
    return lz
for t in ('madera', 'piedra', 'revoque', 'mina'): guardar(f'in_lado_{t}', lado_int(t), textura=True)

def ventana_int(noche=False):
    lz = L(18, 24)
    lz.r(0, 0, 18, 22, O); lz.r(1, 1, 16, 20, MADERA[3]); lz.hl(1, 1, 16, MADERA[5])
    for (px, py) in [(2, 2), (9, 2), (2, 11), (9, 11)]:
        for j in range(8):
            c = ((40, 52, 86) if j < 3 else (30, 38, 66)) if noche else ((170, 196, 210) if j < 2 else (128, 160, 180) if j < 6 else (104, 132, 156))
            lz.hl(px, py + j, 7, c)
        lz.p(px + 1, py + 1, (230, 236, 240) if not noche else (200, 200, 150))
    lz.r(0, 21, 18, 3, CLARA[3]); lz.hl(0, 21, 18, CLARA[4]); lz.hl(0, 23, 18, O)
    return lz
guardar('in_ventana', ventana_int())

def lampara_int():
    lz = L(12, 18)
    lz.r(5, 0, 2, 4, HIERRO[2]); lz.r(1, 3, 10, 2, HIERRO[2])
    lz.r(2, 5, 8, 10, HIERRO[1]); lz.r(3, 6, 6, 8, LUZ[3]); lz.r(4, 7, 2, 3, LUZ[4]); lz.hl(3, 13, 6, LUZ[1]); lz.r(4, 15, 4, 2, HIERRO[2])
    lz.luces.append((6, 10, 46))
    lz.contorno(); return lz
guardar('in_lampara', lampara_int())

def cuadro():
    lz = L(16, 14)
    lz.r(0, 0, 16, 14, O); lz.r(1, 1, 14, 12, (150, 112, 60)); lz.r(2, 2, 12, 10, (196, 178, 140))
    for x in range(3, 13): lz.p(x, 8 + int(2 * math.sin(x / 2)), (96, 116, 70))
    lz.r(5, 4, 3, 3, (230, 200, 110))
    return lz
guardar('in_cuadro', cuadro())

def cama_int():
    lz = L(20, 46)
    lz.r(1, 2, 18, 43, MADERA[2]); lz.r(1, 2, 18, 4, MADERA[4]); lz.hl(1, 2, 18, MADERA[5])      # cabecero
    lz.r(3, 6, 14, 7, CREMA[4]); lz.hl(3, 6, 14, CREMA[5]); lz.hl(3, 12, 14, CREMA[2])              # almohada
    for y in range(13, 42):
        for x in range(2, 18):
            cx, cy = (x - 2) // 4, (y - 13) // 4
            c = LANA[4] if (cx + cy) % 2 else LANA[2]
            if (x - 2) % 4 == 0 or (y - 13) % 4 == 0: c = LANA[1] if (cx + cy) % 2 == 0 else LANA[3]
            if y == 13: c = LANA[5]
            lz.p(x, y, c)
    lz.hl(2, 41, 16, LANA[0]); lz.r(1, 42, 18, 3, MADERA[3]); lz.hl(1, 42, 18, MADERA[4])
    lz.contorno(); return lz
guardar('in_cama', cama_int())

def literas_int():
    lz = L(22, 60)
    for x in (1, 19):
        lz.r(x, 0, 3, 60, MADERA[3]); lz.vl(x, 0, 60, MADERA[5]); lz.vl(x + 2, 0, 60, MADERA[1])
    for y0 in (4, 32):
        lz.r(4, y0, 15, 4, CREMA[4]); lz.hl(4, y0, 15, CREMA[5])
        for y in range(y0 + 4, y0 + 18):
            for x in range(4, 19): lz.p(x, y, (106, 120, 140) if ((x // 3) + (y // 3)) % 2 else (80, 92, 112))
        lz.r(4, y0 + 18, 15, 3, MADERA[2]); lz.hl(4, y0 + 18, 15, MADERA[4])
    for y in range(8, 30, 4): lz.hl(19, y, 3, MADERA[4])
    lz.contorno(); return lz
guardar('in_literas', literas_int())

def estufa_int():
    lz = L(20, 48)
    lz.r(8, 0, 4, 22, HIERRO[2]); lz.vl(8, 0, 22, HIERRO[3]); lz.hl(7, 10, 6, HIERRO[1])                # tubo
    lz.r(2, 22, 16, 22, HIERRO[1]); lz.hl(2, 22, 16, HIERRO[3]); lz.r(1, 21, 18, 2, HIERRO[2])
    lz.r(5, 28, 10, 9, O)
    for j in range(8):
        for i in range(9):
            f = (math.sin(i * 1.7 + j) + j / 4)
            lz.p(6 + i, 29 + j, LUZ[4] if f > 2.2 else LUZ[3] if f > 1.4 else LUZ[2] if f > 0.6 else LUZ[0])
    for x in (3, 15): lz.r(x, 44, 2, 4, HIERRO[1])
    lz.luces.append((10, 33, 40))
    lz.contorno(); return lz
guardar('in_estufa', estufa_int())

def mesa_int(w):
    W = w * 20 - 4; lz = L(W, 25)
    lz.r(1, 8, W - 2, 8, MADERA[4]); lz.hl(1, 8, W - 2, MADERA[5]); lz.hl(1, 15, W - 2, MADERA[2])
    for x in range(1, W - 2, 6): lz.vl(x, 9, 6, MADERA[3])
    lz.r(1, 16, W - 2, 2, MADERA[1])
    for x in (2, W - 5): lz.r(x, 18, 3, 7, MADERA[2]); lz.vl(x, 18, 7, MADERA[4])
    if w >= 2:                                                       # cuenco y taza
        lz.r(W // 2 - 4, 6, 8, 4, CREMA[3]); lz.hl(W // 2 - 4, 6, 8, CREMA[5]); lz.r(W // 2 - 2, 6, 4, 1, (150, 100, 60))
        lz.r(W - 12, 6, 4, 4, (176, 150, 110))
    else:
        lz.r(W // 2 - 2, 4, 4, 5, (226, 200, 110)); lz.p(W // 2 - 1, 3, LUZ[4]); lz.luces.append((W // 2, 4, 26))   # vela
    lz.contorno(); return lz
guardar('in_mesa1', mesa_int(1)); guardar('in_mesa2', mesa_int(2))

def silla_int():
    lz = L(12, 22)
    lz.r(2, 0, 2, 16, MADERA[2]); lz.r(8, 0, 2, 16, MADERA[2]); lz.r(2, 2, 8, 2, MADERA[4]); lz.r(2, 6, 8, 2, MADERA[3])
    lz.r(1, 12, 10, 3, MADERA[4]); lz.hl(1, 12, 10, MADERA[5])
    for x in (1, 9): lz.r(x, 15, 2, 7, MADERA[2])
    lz.contorno(); return lz
guardar('in_silla', silla_int())

def estanteria_int(w, contenido):
    W = w * 20 - 2; lz = L(W, 48)
    lz.r(0, 0, W, 48, MADERA[1]); lz.r(1, 1, W - 2, 46, (44, 30, 26))
    g = np.random.default_rng(w * 7 + len(contenido))
    for y in (14, 28, 42):
        lz.r(1, y, W - 2, 3, MADERA[4]); lz.hl(1, y, W - 2, MADERA[5])
        x = 2
        while x < W - 4:
            if contenido == 'libros':
                ww, hh = int(g.integers(2, 4)), int(g.integers(8, 12)); c = [(120, 40, 40), (60, 80, 110), (90, 110, 60), (150, 120, 60), (110, 70, 50)][int(g.integers(5))]
                lz.r(x, y - hh, ww, hh, c); lz.vl(x, y - hh, hh, osc(c, 1.3) if max(c) < 190 else c); lz.hl(x, y - hh + 2, ww, (200, 180, 120))
                x += ww + (1 if g.random() < 0.2 else 0)
            elif contenido == 'tarros':
                c = [(110, 150, 160), (200, 190, 170), (150, 70, 60), (120, 140, 90)][int(g.integers(4))]
                lz.r(x, y - 7, 4, 7, c); lz.r(x, y - 9, 4, 2, CREMA[3]); lz.p(x, y - 6, (240, 240, 240)); x += 6
            else:
                lz.r(x, y - 5, 7, 5, (186, 120, 56)); lz.hl(x + 1, y - 6, 5, (226, 168, 92)); lz.hl(x, y - 1, 7, (130, 80, 40)); x += 8
    lz.vl(0, 0, 48, MADERA[3]); lz.vl(W - 1, 0, 48, MADERA[0]); lz.hl(0, 0, W, MADERA[4])
    lz.contorno(); return lz
for w in (1, 2):
    for c in ('libros', 'tarros', 'pan'): guardar(f'in_estanteria_{c}{w}', estanteria_int(w, c))

def mostrador_int(w, pan=False):
    W = w * 20; lz = L(W, 28)
    lz.r(0, 4, W, 24, MADERA[3])
    for x in range(0, W, 10): lz.r(x + 1, 10, 8, 16, MADERA[2]); lz.hl(x + 1, 10, 8, MADERA[1]); lz.vl(x + 8, 10, 16, MADERA[4])
    lz.r(0, 4, W, 5, MADERA[4]); lz.hl(0, 4, W, MADERA[5]); lz.hl(0, 9, W, MADERA[1])
    if pan:
        for k in range(w * 2):
            x = 3 + k * 10
            lz.r(x - 1, 1, 9, 4, (150, 110, 60)); lz.hl(x - 1, 1, 9, (186, 140, 80))                # cesta
            lz.r(x, 0, 7, 3, (196, 130, 60)); lz.hl(x + 1, 0, 5, (236, 180, 100))
    lz.contorno(); return lz
guardar('in_mostrador3', mostrador_int(3)); guardar('in_mostrador4', mostrador_int(4)); guardar('in_mostrador5', mostrador_int(5, True))

def horno_int():
    lz = L(40, 50)
    for y in range(48):
        for x in range(40):
            d = ((x - 20) / 20) ** 2 + (max(0, 20 - y) / 20) ** 2
            if d > 1: continue
            row = y // 4; off = (row % 2) * 3; lx = (x + off) % 6
            c = TEJA[3] if ((x + off) // 6 + row) % 3 else TEJA[2]
            if lx == 0 or y % 4 == 3: c = TEJA[0]
            if y % 4 == 0 and lx > 0: c = TEJA[4]
            lz.p(x, y, c)
    for j in range(14):
        for i in range(20):
            d = ((i - 10) / 10) ** 2 + (max(0, 6 - j) / 6) ** 2
            if d > 1: continue
            f = math.sin(i * 1.3) * 0.5 + j / 5
            lz.p(10 + i, 28 + j, LUZ[4] if f > 2 else LUZ[3] if f > 1.3 else LUZ[2] if f > 0.6 else (60, 24, 16))
    lz.r(8, 42, 24, 3, CLARA[3]); lz.hl(8, 42, 24, CLARA[4])
    lz.luces.append((20, 36, 60))
    lz.contorno(); return lz
guardar('in_horno', horno_int())

def alfombra_int(w, h):
    W, H = (w * 40 - 10) // 2, (h * 40 - 10) // 2; lz = L(W, H)
    for y in range(H):
        for x in range(W):
            b = min(x, y, W - 1 - x, H - 1 - y)
            c = (74, 30, 30) if b < 1 else (196, 160, 100) if b < 3 else (140, 52, 46) if ((x // 4) + (y // 4)) % 2 else (122, 42, 40)
            if b >= 3 and (x + y) % 8 == 0: c = (190, 150, 90)
            lz.p(x, y, c)
    for x in range(0, W, 2): lz.p(x, 0, (220, 200, 150)); lz.p(x, H - 1, (220, 200, 150))
    return lz
guardar('in_alfombra3x2', alfombra_int(3, 2)); guardar('in_alfombra2x4', alfombra_int(2, 4))

def camilla_int():
    lz = L(40, 26)
    lz.r(0, 5, 40, 12, CREMA[4]); lz.hl(0, 5, 40, CREMA[5]); lz.r(2, 6, 9, 5, (250, 248, 240)); lz.hl(0, 16, 40, CREMA[2])
    lz.r(0, 17, 40, 2, HIERRO[3])
    for x in (2, 36): lz.r(x, 19, 2, 7, HIERRO[2])
    lz.contorno(); return lz
guardar('in_camilla', camilla_int())

def cortina_int(w, ramp=None):
    ramp = ramp or CREMA
    W = w * 20; lz = L(W, 40)
    lz.r(0, 0, W, 3, MADERA[2]); lz.hl(0, 0, W, MADERA[4])
    for y in range(3, 39):
        for x in range(W):
            if W * 0.3 < x < W * 0.7 and y > 6: continue
            k = math.sin(x / 1.6)
            lz.p(x, y, ramp[4] if k > 0.5 else ramp[3] if k > -0.3 else ramp[1])
    lz.contorno(); return lz
ROJO = [(50, 16, 18), (96, 28, 30), (124, 38, 38), (150, 48, 44), (176, 64, 54), (200, 90, 70)]
guardar('in_cortina2', cortina_int(2)); guardar('in_cortina3', cortina_int(3, ROJO))

def taquillas_int(n=4):
    W = (n * 22 + 2) // 2; lz = L(W, 50)
    for k in range(n):
        x = k * 11
        lz.r(x, 0, 11, 48, (88, 96, 108)); lz.vl(x, 0, 48, (120, 128, 140)); lz.vl(x + 10, 0, 48, (56, 62, 72))
        for j in range(3): lz.hl(x + 3, 4 + j * 2, 5, (50, 54, 62))
        lz.r(x + 8, 22, 1, 4, (210, 210, 216))
    lz.contorno(); return lz
guardar('in_taquillas4', taquillas_int())

def estandarte_int():
    lz = L(32, 48)
    lz.r(0, 0, 32, 3, MADERA[3]); lz.hl(0, 0, 32, (200, 156, 70))
    for y in range(3, 44):
        ab = 0 if y < 38 else (y - 38)
        lz.r(3 + ab, y, 26 - 2 * ab, 1, (84, 52, 90) if 4 < y < 42 else (60, 36, 66))
    for y in range(3, 42): lz.p(4, y, (200, 156, 70)); lz.p(27, y, (200, 156, 70))
    for (dx, dy) in [(9, 18), (17, 18), (13, 12)]: lz.r(dx, dy, 7, 6, CARBON[2]); lz.hl(dx, dy, 7, CARBON[5]); lz.p(dx + 6, dy + 5, CARBON[0])
    for k in range(6): lz.p(8 + k, 30 - k // 2, (210, 170, 80)); lz.p(23 - k, 30 - k // 2, (210, 170, 80))
    lz.contorno(); return lz
guardar('in_estandarte', estandarte_int())

def escritorio_int():
    lz = L(60, 30)
    lz.r(0, 6, 60, 24, MADERA[3]); lz.r(0, 6, 60, 5, MADERA[4]); lz.hl(0, 6, 60, MADERA[5])
    for x in (4, 40): lz.r(x, 13, 16, 14, MADERA[2]); lz.hl(x, 13, 16, MADERA[1]); lz.r(x + 7, 18, 3, 2, (196, 162, 92))
    lz.r(24, 2, 10, 6, CREMA[5]); lz.r(26, 3, 6, 1, (90, 80, 70)); lz.r(36, 3, 6, 4, (110, 40, 40))           # papeles y libro
    lz.r(48, 0, 4, 6, (60, 80, 50)); lz.r(47, 0, 6, 2, (230, 200, 110)); lz.luces.append((50, 2, 30))
    lz.contorno(); return lz
guardar('in_escritorio', escritorio_int())

def planta_int():
    lz = L(16, 25)
    lz.r(3, 15, 10, 9, (150, 82, 56)); lz.hl(3, 15, 10, (186, 110, 76)); lz.r(4, 23, 8, 1, (110, 60, 44))
    for (x, y, r) in [(8, 8, 5), (4, 11, 3.5), (12, 11, 3.5), (8, 4, 3.5)]: disco(lz, x, y, r, H_VERDE)
    lz.contorno(); return lz
guardar('in_planta', planta_int())

def sacos_int():
    lz = L(22, 18)
    harina = [(120, 104, 80), (170, 152, 120), (204, 188, 156), (226, 214, 188)]
    for (x0, y0) in [(0, 4), (10, 5), (5, 0)]:
        for y in range(y0, y0 + 13):
            for x in range(x0 + 1, x0 + 11):
                k = (x - x0) / 11
                lz.p(x, y, harina[3] if k < 0.25 else harina[2] if k < 0.7 else harina[1])
        lz.hl(x0 + 3, y0, 6, harina[0])
    lz.contorno(); return lz
guardar('in_sacos', sacos_int())

with open(f'{OUT}/manifiesto.json', 'w') as fh: json.dump(man, fh, indent=1, sort_keys=True)
print('interiores', len(man) - man_previo, 'piezas')

# =================================================================================================
# FILA 4: animaciones de trabajo. Capas de herramienta a la resolución del A1 (48x64, 1 px = 1 px),
# con el agarre en la mano del fotograma «derecha_reposo» (22, 52); «hornear» va con el A1 de espaldas.
# =================================================================================================
def guardar1(nombre, lz, **meta):
    Image.fromarray(lz.a, 'RGBA').save(f'{OUT}/{nombre}.png', optimize=True)
    man[nombre] = {'w': lz.w, 'h': lz.h, **meta}

def linea(lz, x0, y0, x1, y1, c, g=2):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) or 1
    for i in range(n + 1):
        x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        lz.r(round(x), round(y), g, g, c)

def herramienta(tipo, punta, agarre=(22, 52), extra=None):
    lz = L(48, 64)
    gx, gy = agarre; px, py = punta
    dx, dy = px - gx, py - gy; n = math.hypot(dx, dy) or 1; ux, uy = dx / n, dy / n
    linea(lz, gx - ux * 9, gy - uy * 9, px, py, MADERA[4] if tipo != 'hornear' else MADERA[5])     # mango
    linea(lz, gx - ux * 9, gy - uy * 9, px - ux * 2, py - uy * 2, MADERA[5], 1)
    vx, vy = -uy, ux                                                                                  # perpendicular
    if tipo == 'pala':
        for k in range(-3, 4):
            for j in range(0, 6): lz.r(round(px + vx * k + ux * j), round(py + vy * k + uy * j), 1, 1, HIERRO[3] if j < 2 else HIERRO[2])
        if extra == 'carbon':
            for k in (-2, 0, 2): lz.r(round(px + vx * k - 2), round(py + vy * k - 3), 2, 2, CARBON[1]); lz.p(round(px + vx * k - 2), round(py + vy * k - 3), CARBON[5])
    elif tipo == 'pico':
        for k in range(-7, 8):
            c = HIERRO[3] if abs(k) < 5 else HIERRO[2]
            lz.r(round(px + vx * k + ux * (abs(k) * 0.25)), round(py + vy * k + uy * (abs(k) * 0.25)), 2, 2, c)
    elif tipo == 'martillo':
        for k in range(-3, 4):
            for j in range(0, 4): lz.r(round(px + vx * k + ux * j), round(py + vy * k + uy * j), 1, 1, HIERRO[3] if j < 2 else HIERRO[1])
    elif tipo == 'hornear':
        lz.r(px - 7, py - 6, 14, 7, MADERA[4]); lz.hl(px - 7, py - 6, 14, MADERA[5])
        if extra == 'pan': lz.r(px - 5, py - 9, 10, 4, (196, 130, 60)); lz.hl(px - 4, py - 9, 8, (236, 180, 100))
    lz.contorno()
    if extra == 'chispas':
        for (ox, oy) in [(3, -4), (5, 1), (-2, -5), (6, -2)]: lz.p(px + ox, py + oy, LUZ[4]); lz.p(px + ox + 1, py + oy, LUZ[3])
    if extra == 'polvo':
        for (ox, oy) in [(4, 2), (6, -1), (-3, 3), (8, 1), (2, 4)]: lz.r(px + ox, py + oy, 2, 2, (170, 160, 150))
    return lz

def monton_pie():
    lz = L(48, 64)
    for (x, y) in [(36, 60), (39, 58), (42, 60), (38, 61), (44, 61), (41, 57), (35, 62)]:
        lz.r(x, y, 3, 3, CARBON[2]); lz.p(x, y, CARBON[5])
    lz.contorno(); return lz

for k, (p, ex) in enumerate([((6, 34), None), ((36, 42), None), ((40, 59), None), ((37, 49), 'carbon')]):
    capa = herramienta('pala', p, extra=ex); capa.pegar(monton_pie(), 0, 0); guardar1(f'acc_pala{k}', capa)
for k, (p, ex) in enumerate([((12, 26), None), ((32, 28), None), ((41, 56), 'polvo'), ((37, 46), None)]):
    guardar1(f'acc_pico{k}', herramienta('pico', p, extra=ex))
for k, (p, ex) in enumerate([((17, 33), None), ((30, 36), None), ((37, 50), 'chispas'), ((33, 44), None)]):
    guardar1(f'acc_martillo{k}', herramienta('martillo', p, extra=ex))
for k, (dy, ex) in enumerate([(0, 'pan'), (-4, 'pan'), (-8, None), (-4, None)]):
    guardar1(f'acc_hornear{k}', herramienta('hornear', (24, 14 + dy), agarre=(24, 50 + dy // 2), extra=ex))

# bocadillos de interacción (fila 4: «…», «!», pan, corazón) y brillo de «recoger»
def bocadillo(tipo):
    lz = L(14, 14)
    lz.r(1, 0, 12, 10, (250, 244, 230)); lz.r(0, 1, 14, 8, (250, 244, 230)); lz.r(5, 10, 3, 2, (250, 244, 230)); lz.p(6, 12, (250, 244, 230))
    if tipo == 'hablar':
        for x in (3, 6, 9): lz.r(x, 4, 2, 2, O)
    elif tipo == 'alerta':
        lz.r(6, 2, 2, 4, (60, 30, 26)); lz.r(6, 7, 2, 1, (60, 30, 26))
    elif tipo == 'pan':
        lz.r(3, 3, 8, 4, (196, 130, 60)); lz.hl(4, 2, 6, (236, 180, 100)); lz.hl(3, 6, 8, (130, 80, 40))
    elif tipo == 'corazon':
        for (x, y, w) in [(3, 2, 3), (8, 2, 3), (2, 3, 10), (3, 5, 8), (4, 6, 6), (5, 7, 4), (6, 8, 2)]: lz.r(x, y, w, 1, (200, 40, 50))
        lz.r(2, 4, 10, 1, (200, 40, 50)); lz.p(4, 3, (240, 120, 120))
    lz.contorno(); return lz
for t in ('hablar', 'alerta', 'pan', 'corazon'): guardar(f'bocadillo_{t}', bocadillo(t))
def brillo():
    lz = L(16, 10)
    for (x0, y0, x1, y1) in [(2, 3, 4, 7), (8, 0, 8, 5), (14, 3, 12, 7)]: linea(lz, x0, y0, x1, y1, (250, 240, 200), 1)
    return lz
guardar('brillo', brillo())

with open(f'{OUT}/manifiesto.json', 'w') as fh: json.dump(man, fh, indent=1, sort_keys=True)
print('animaciones listas', len(man))
