"""Kit común del arte de Panem (estilo de los collages del propietario).

Paletas medidas en las láminas, lienzo en rejilla de arte (1 píxel de arte = 2 px del juego), materiales
(adoquín, mampostería, revoque, tablas, tejas), ventanas, puertas, árboles, letreros y la salida
public/arte/<grupo>/*.png + manifiesto.json. Cada script de zona hace `from kit import *` y `salida('grupo')`.
"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np

REF = sys.argv[1] if len(sys.argv) > 1 else '../ref/Panem-para-Claude'
OUT = 'public/arte/d12c'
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

def osc(c, k=0.72): return tuple(int(v * k) for v in c[:3])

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

def arbusto(semilla, ramp=H_VERDE, flores=None):
    g = np.random.default_rng(semilla); lz = L(28, 22)
    for _ in range(10): disco(lz, g.uniform(8, 20), g.uniform(8, 15), g.uniform(4, 6.5), ramp)
    if flores:
        for _ in range(9):
            x, y = int(g.integers(5, 23)), int(g.integers(4, 16))
            if lz.a[y, x, 3]: lz.p(x, y, flores); lz.p(x + 1, y, osc(flores, 0.75))
    lz.contorno(); return lz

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

def toldo_rayas(lz, x0, y0, w, h, c1, c2):
    for x in range(x0, x0 + w):
        c = c1 if ((x - x0) // 6) % 2 == 0 else c2
        for y in range(y0, y0 + h):
            cc = tuple(min(255, int(v * 1.15)) for v in c) if y == y0 else osc(c, 0.8) if y >= y0 + h - 2 else c
            lz.p(x, y, cc)
        if (x - x0) % 6 in (1, 2, 3, 4): lz.p(x, y0 + h, osc(c, 0.8)); lz.p(x, y0 + h + 1, O)
        else: lz.p(x, y0 + h, O)
    lz.hl(x0, y0 - 1, w, O); lz.vl(x0, y0, h, O); lz.vl(x0 + w - 1, y0, h, O)

def guardar1(nombre, lz, **meta):
    Image.fromarray(lz.a, 'RGBA').save(f'{OUT}/{nombre}.png', optimize=True)
    man[nombre] = {'w': lz.w, 'h': lz.h, **meta}

def linea(lz, x0, y0, x1, y1, c, g=2):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) or 1
    for i in range(n + 1):
        x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        lz.r(round(x), round(y), g, g, c)


def salida(grupo):
    """Elige la carpeta de salida public/arte/<grupo> y empieza un manifiesto vacío."""
    global OUT
    OUT = f'public/arte/{grupo}'
    os.makedirs(OUT, exist_ok=True)
    man.clear()


def cerrar(msg=''):
    """Escribe el manifiesto de la carpeta actual."""
    with open(f'{OUT}/manifiesto.json', 'w') as fh: json.dump(man, fh, indent=1, sort_keys=True)
    if msg: print(msg, len(man))
