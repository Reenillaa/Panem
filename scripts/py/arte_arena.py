"""Arte de la Arena del bosque con el aspecto de ARENA-bosque.png (lámina del propietario).

Uso: python3 -I scripts/py/arena_plano.py && python3 -I scripts/py/arte_arena.py
Salida: public/arte/arena/*.png + manifiesto.json

El suelo entero (hierba, caminos de losetas color melocotón con sus rellanos, bancales con muro de piedra,
agua con orilla, cascadas, puentes, muelle, peñascos) se pinta de una vez a partir del plano y se guarda a
resolución de arte (1280x720, el juego lo amplía x2). Lo que tiene altura (árboles, pinos, abedules,
juncos, rocas, menhires, faroles, puestos y la cornucopia) son piezas sueltas que se ordenan con el jugador.
"""
import math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import *

salida('arena')
PLANO = [l.rstrip('\n') for l in open('src/game/arena-bosque.txt')]
GH, GW = len(PLANO), len(PLANO[0])
def at(x, y): return PLANO[y][x] if 0 <= x < GW and 0 <= y < GH else '#'

# ---------------------------------------------------------------- rampas medidas en ARENA-bosque.png
A_HIERBA = [(46, 70, 30), (72, 100, 34), (104, 132, 38), (136, 158, 42), (162, 176, 46), (190, 192, 58), (218, 208, 92)]
A_CAMINO = [(112, 84, 68), (164, 126, 100), (210, 164, 126), (230, 184, 144), (244, 202, 162), (252, 222, 186)]
A_AGUA = [(8, 52, 64), (10, 82, 98), (16, 108, 124), (34, 134, 146), (84, 176, 174), (180, 228, 214)]
A_PINO = [(6, 28, 34), (10, 50, 54), (22, 76, 62), (40, 106, 72), (76, 142, 80), (124, 180, 92)]
A_COPA = [(28, 50, 32), (48, 82, 40), (78, 116, 44), (112, 146, 48), (150, 174, 56), (192, 200, 82)]
A_LIMA = [(40, 62, 30), (74, 106, 36), (112, 142, 40), (150, 170, 44), (184, 192, 58), (220, 214, 96)]
A_AMAR = [(70, 56, 20), (124, 98, 24), (172, 142, 32), (208, 178, 44), (234, 206, 70), (248, 230, 124)]
A_NAR = [(60, 34, 20), (118, 58, 22), (170, 94, 30), (208, 130, 36), (238, 168, 44), (250, 202, 86)]
A_ROCA = [(38, 36, 40), (66, 64, 68), (96, 94, 96), (126, 122, 120), (156, 152, 146), (194, 190, 178)]
ORO = [(84, 52, 22), (138, 90, 38), (196, 140, 52), (230, 178, 66), (248, 208, 94), (255, 238, 156)]
AZUL = [(20, 28, 62), (34, 50, 100), (54, 76, 136), (88, 110, 168)]
CREMA_T = [(170, 160, 136), (214, 206, 180), (240, 234, 210)]
FLORES = [(246, 242, 228), (238, 170, 196), (250, 214, 84), (186, 160, 226), (240, 132, 120)]

T = 20
CAMINO = set('=HXD')
PLAZA = set('pCSLF')
AGUA = set('~w')

# =================================================================================================
# SUELO
# =================================================================================================
S = L(GW * T, GH * T)
g = np.random.default_rng(1201)
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion
PW, PH = GW * T, GH * T

def mascara(chars, sigma=4.0, umbral=0.5, ruido=0.0, sem=0):
    """Máscara a nivel de píxel de las casillas con esos caracteres, con bordes redondeados y orgánicos."""
    m = np.zeros((GH, GW), float)
    for y in range(GH):
        for x in range(GW):
            if at(x, y) in chars: m[y, x] = 1
    m = np.kron(m, np.ones((T, T)))
    m = gaussian_filter(m, sigma, mode='nearest')
    if ruido:
        n = gaussian_filter(np.random.default_rng(sem).random((PH, PW)), 3) - 0.5
        m = m + n * ruido
    return m > umbral

def pinta(mask, color):
    S.a[mask] = (*color, 255)

# ---------------------------------------------------------------- hierba: manchas suaves y sombra bajo el bosque
campo = gaussian_filter(g.random((PH, PW)), 14); campo = (campo - campo.min()) / (campo.max() - campo.min())
fino = g.random((PH, PW))
bosque = np.zeros((GH, GW), float)
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        bosque[y, x] = 1.0 if c in 'P' else 0.8 if c in 'T' else 0.5 if c in 'B' else 0.25 if c in 'b*' else 0
bosque = gaussian_filter(np.kron(bosque, np.ones((T, T))), 9)
idx = np.clip((campo * 2.2 + 2.0 - bosque * 2.2 + (fino - 0.5) * 1.3).round(), 0, 5).astype(int)
for k in range(6):
    S.a[idx == k] = (*A_HIERBA[k], 255)
# briznas: trazos verticales de 2 px más claros
for _ in range(PW * PH // 40):
    x, y = int(g.integers(PW)), int(g.integers(1, PH))
    k = idx[y, x]
    if k >= 1: S.p(x, y, A_HIERBA[min(k + 1, 6)]); S.p(x, y - 1, A_HIERBA[min(k + 2, 6)])
# flores en las casillas «,» y sueltas por los claros
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        n = int(g.integers(5, 9)) if c == ',' else (1 if c == '.' and g.random() < 0.3 else 0)
        for _ in range(n):
            fx, fy = x * T + int(g.integers(1, T - 2)), y * T + int(g.integers(1, T - 2)); f = FLORES[int(g.integers(len(FLORES)))]
            S.p(fx, fy, f); S.p(fx + 1, fy, f); S.p(fx, fy + 1, osc(f, 0.85)); S.p(fx + 1, fy + 1, osc(f, 0.7)); S.p(fx, fy + 2, A_HIERBA[1])

# ---------------------------------------------------------------- peñascos: columnas de roca con cara vertical al sur
roca = mascara('Mcl', 3, 0.5, 0.25, 5)
cara = roca & ~np.roll(roca, -9, axis=0)            # los 9 px de abajo de cada masa
cara[-9:, :] = roca[-9:, :] & False
for k in range(1, 10):
    pass
rr = np.random.default_rng(7)
from scipy.spatial import cKDTree
ys, xs = np.nonzero(roca)
semillas = np.stack([rr.uniform(0, PW, 2600), rr.uniform(0, PH, 2600)], 1)
semillas[:, 1] *= 1.0
arbol_k = cKDTree(semillas * [1, 1.35])                      # piedras algo más anchas que altas
d, i = arbol_k.query(np.stack([xs, ys * 1.0], 1) * [1, 1.35], k=2)
for (y, x, (d1, d2), (i1, _)) in zip(ys, xs, d, i):
    sx, sy = semillas[i1]
    luz = (x - sx) * -0.7 + (y - sy) * -1.0
    if cara[y, x]:
        c = A_ROCA[2] if luz > 0 else A_ROCA[1]
        if (x + int(sx)) % 6 == 0: c = A_ROCA[0]
    else:
        c = A_ROCA[5] if luz > 3.5 else A_ROCA[4] if luz > 0 else A_ROCA[3] if luz > -3 else A_ROCA[2]
    if d2 - d1 < 1.3: c = A_ROCA[0] if not cara[y, x] else O
    S.p(x, y, c)
borde = roca & ~binary_erosion(roca)
pinta(borde, O)
arriba = roca & ~np.roll(roca, 1, axis=0)
pinta(arriba & ~borde, A_ROCA[5])
# musgo sobre las masas
for _ in range(220):
    y, x = int(g.integers(PH)), int(g.integers(PW))
    if roca[y, x] and not cara[y, x]:
        for j in range(3):
            for i in range(5 - j * 2):
                if roca[min(y + j, PH - 1), min(x + i + j, PW - 1)]: S.p(x + i + j, y + j, A_HIERBA[3 + (i + j) % 2])
# sombra de la roca sobre la hierba
somb = binary_dilation(roca, iterations=3) & ~roca
somb = somb & np.roll(roca, 3, axis=0)
S.a[somb, :3] = (S.a[somb, :3] * 0.7).astype(np.uint8)

# ---------------------------------------------------------------- agua: orillas redondeadas, espuma, nenúfares y cascadas
agua_m = mascara('~wXD', 4.5, 0.5, 0.35, 9)
cam_m = mascara('=HpCSLF', 0.01, 0.5)
agua_m &= ~cam_m
casc = mascara('w', 2, 0.5)
ys, xs = np.nonzero(agua_m)
for y, x in zip(ys, xs):
    k = math.sin(x * 0.35 + y * 0.9) + math.sin(x * 0.13 - y * 0.31)
    c = A_AGUA[3] if k > 1.3 else A_AGUA[2] if k > -0.9 else A_AGUA[1]
    if casc[y, x]:
        v = (x * 7 + y * 3 // 4) % 9
        c = A_AGUA[5] if v < 2 else A_AGUA[4] if v < 4 else A_AGUA[3] if v < 7 else A_AGUA[2]
    S.p(x, y, c)
orilla_in = agua_m & ~binary_erosion(agua_m)
orilla_in2 = binary_erosion(agua_m) & ~binary_erosion(agua_m, iterations=3)
orilla_out = binary_dilation(agua_m) & ~agua_m & ~cam_m
pinta(orilla_in2 & (np.indices((PH, PW)).sum(0) % 5 != 0), A_AGUA[4])
pinta(orilla_in, A_AGUA[5])
pinta(orilla_out, (40, 52, 30))
# espuma al pie de las cascadas
for y in range(GH):
    for x in range(GW):
        if at(x, y) == 'w' and at(x, y + 1) == '~':
            for _ in range(30):
                fx, fy = x * T + int(g.integers(0, T)), (y + 1) * T + int(g.integers(0, 6))
                if agua_m[min(fy, PH - 1), min(fx, PW - 1)]: S.r(fx, fy, 2, 1, A_AGUA[5])
for _ in range(90):
    y, x = int(g.integers(PH)), int(g.integers(PW))
    if not (agua_m[y, x] and x > 43 * T and y < 12 * T and binary_erosion(agua_m, iterations=4)[y, x]): continue
    for j in range(-2, 3):
        for i in range(-3, 4):
            if (i / 3.4) ** 2 + (j / 2.2) ** 2 <= 1 and not (i > 0 and j == 0): S.p(x + i, y + j, (64, 132, 58) if j < 1 else (40, 96, 46))
    if g.random() < 0.5: S.r(x - 1, y - 1, 2, 2, (240, 160, 190)); S.p(x, y - 1, (252, 220, 230))

# ---------------------------------------------------------------- caminos y plaza
def losetas(x0, y0, w, h, lado=5, ramp=A_CAMINO, sem=0):
    r = np.random.default_rng(sem)
    S.r(x0, y0, w, h, ramp[3])
    for j in range(y0, y0 + h):
        for i in range(x0, x0 + w):
            if (i % lado) == 0 or (j % lado) == 0: S.p(i, j, ramp[2])
            elif (i % lado) == 1 and (j % lado) != 0 or (j % lado) == 1: S.p(i, j, ramp[4])
            if r.random() < 0.03: S.p(i, j, ramp[5])

# caminos: losetas pequeñas, bordillo oscuro donde lindan con la hierba, rellanos en los cruces
for y in range(GH):
    for x in range(GW):
        c = at(x, y); x0, y0 = x * T, y * T
        if c in CAMINO or c in PLAZA: losetas(x0, y0, T, T, 5 if c in CAMINO else 10, sem=x * 31 + y)
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c not in CAMINO and c not in PLAZA: continue
        x0, y0 = x * T, y * T
        for (dx, dy, bx, by, bw, bh) in [(0, -1, 0, 0, T, 1), (0, 1, 0, T - 1, T, 1), (-1, 0, 0, 0, 1, T), (1, 0, T - 1, 0, 1, T)]:
            n = at(x + dx, y + dy)
            if n not in CAMINO and n not in PLAZA and n not in AGUA:
                S.r(x0 + bx, y0 + by, bw, bh, A_CAMINO[0])
                S.r(x0 + bx + (1 if dx == -1 else -1 if dx == 1 else 0), y0 + by + (1 if dy == -1 else -1 if dy == 1 else 0), bw, bh, A_CAMINO[1])
def es_cam(c): return c in CAMINO
for y in range(GH):
    for x in range(GW):
        if at(x, y) != '=' : continue
        h = es_cam(at(x - 1, y)) or es_cam(at(x + 1, y)); v = es_cam(at(x, y - 1)) or es_cam(at(x, y + 1))
        if h and v:
            x0, y0 = x * T - 6, y * T - 6
            losetas(x0, y0, T + 12, T + 12, 8, sem=x + y)
            for k in range(T + 12):
                S.p(x0 + k, y0, A_CAMINO[1]); S.p(x0 + k, y0 + T + 11, A_CAMINO[0]); S.p(x0, y0 + k, A_CAMINO[1]); S.p(x0 + T + 11, y0 + k, A_CAMINO[0])
            for k in range(T + 2):
                S.p(x0 + 5 + k, y0 + 5, A_CAMINO[2]); S.p(x0 + 5 + k, y0 + T + 6, A_CAMINO[5]); S.p(x0 + 5, y0 + 5 + k, A_CAMINO[2]); S.p(x0 + T + 6, y0 + 5 + k, A_CAMINO[5])

# plaza: borde de piedra clara alrededor de toda la explanada
xs = [x for y in range(GH) for x in range(GW) if at(x, y) in PLAZA]; ys = [y for y in range(GH) for x in range(GW) if at(x, y) in PLAZA]
px0, px1, py0, py1 = min(xs) * T, (max(xs) + 1) * T, min(ys) * T, (max(ys) + 1) * T
for k in range(px0, px1): S.p(k, py0, A_CAMINO[0]); S.p(k, py0 + 1, A_CAMINO[5]); S.p(k, py1 - 1, A_CAMINO[0]); S.p(k, py1 - 2, A_CAMINO[1])
for k in range(py0, py1): S.p(px0, k, A_CAMINO[0]); S.p(px0 + 1, k, A_CAMINO[5]); S.p(px1 - 1, k, A_CAMINO[0]); S.p(px1 - 2, k, A_CAMINO[1])
for k in range(px0 + 6, px1 - 6): S.p(k, py0 + 6, A_CAMINO[2]); S.p(k, py1 - 7, A_CAMINO[2])
for k in range(py0 + 6, py1 - 6): S.p(px0 + 6, k, A_CAMINO[2]); S.p(px1 - 7, k, A_CAMINO[2])

# puentes y muelle: tablones con barandilla oscura
for y in range(GH):
    for x in range(GW):
        c = at(x, y); x0, y0 = x * T, y * T
        if c == 'X':
            vert = at(x, y - 1) in CAMINO | {'X'} or at(x, y + 1) in CAMINO | {'X'}
            if vert and not (at(x - 1, y) in CAMINO | {'X'} or at(x + 1, y) in CAMINO | {'X'}):
                for j in range(T):
                    S.r(x0 + 2, y0 + j, T - 4, 1, MADERA[4] if j % 4 else MADERA[2])
                S.r(x0 + 1, y0, 2, T, MADERA[1]); S.r(x0 + T - 3, y0, 2, T, MADERA[1]); S.vl(x0, y0, T, O); S.vl(x0 + T - 1, y0, T, O)
            else:
                for i in range(T):
                    S.r(x0 + i, y0 + 3, 1, T - 6, MADERA[4] if i % 4 else MADERA[2])
                S.r(x0, y0 + 1, T, 2, MADERA[1]); S.r(x0, y0 + T - 3, T, 2, MADERA[1]); S.hl(x0, y0, T, O); S.hl(x0, y0 + T - 1, T, O)
        if c == 'D':
            for i in range(T):
                S.r(x0 + i, y0, 1, T, MADERA[4] if i % 5 else MADERA[2])
            S.hl(x0, y0, T, MADERA[5]); S.hl(x0, y0 + T - 1, T, O)
            for (px, py) in ((1, T - 3), (T - 3, T - 3)): S.r(x0 + px, y0 + py, 2, 4, MADERA[1])

# escaleras: peldaños de piedra
for y in range(GH):
    for x in range(GW):
        if at(x, y) != 'H': continue
        x0, y0 = x * T, y * T
        for k in range(4):
            yy = y0 + k * 5
            S.r(x0 + 1, yy, T - 2, 5, A_ROCA[4]); S.hl(x0 + 1, yy, T - 2, A_ROCA[5]); S.hl(x0 + 1, yy + 4, T - 2, A_ROCA[2])
        S.vl(x0, y0, T, A_ROCA[1]); S.vl(x0 + T - 1, y0, T, A_ROCA[1])

# muros de bancal: borde de hierba arriba y cara de bloques grises (la lámina los dibuja bajo cada bloque)
def bloques(x0, y0, w, h, sem):
    r = np.random.default_rng(sem)
    S.r(x0, y0, w, h, A_ROCA[2])
    y, fila = y0, 0
    while y < y0 + h:
        hh = 5; x = x0 - (fila % 2) * 4
        while x < x0 + w:
            ww = int(r.integers(6, 10))
            for j in range(hh):
                for i in range(ww):
                    if x0 <= x + i < x0 + w and y + j < y0 + h:
                        c = A_ROCA[4] if j == 0 else A_ROCA[3] if i == 0 else A_ROCA[1] if (j == hh - 1 or i == ww - 1) else A_ROCA[3 if r.random() < 0.7 else 2]
                        S.p(x + i, y + j, c)
            x += ww
        y += hh; fila += 1
for y in range(GH):
    for x in range(GW):
        if at(x, y) != '_': continue
        x0, y0 = x * T, y * T
        bloques(x0, y0 + 6, T, T - 6, x * 7 + y)
        S.hl(x0, y0 + 5, T, A_HIERBA[5]); S.hl(x0, y0 + 6, T, A_HIERBA[1])
        for i in range(0, T, 3):
            if g.random() < 0.4: S.p(x0 + i, y0 + 7, A_HIERBA[3]); S.p(x0 + i, y0 + 8, A_HIERBA[2])
        if at(x - 1, y) != '_': S.vl(x0, y0 + 6, T - 6, O)
        if at(x + 1, y) != '_': S.vl(x0 + T - 1, y0 + 6, T - 6, O)

# boca de la cueva
cx, cy = next((x, y) for y in range(GH) for x in range(GW) if at(x, y) == 'c')
x0, y0 = cx * T - 4, cy * T - 14
for j in range(34):
    for i in range(28):
        d = ((i - 14) / 14) ** 2 + ((j - 20) / 20) ** 2
        if d <= 1 and j < 34: S.p(x0 + i, y0 + j, (10, 8, 12) if d < 0.7 else (26, 22, 26))
        elif d <= 1.35 and j < 34: S.p(x0 + i, y0 + j, A_ROCA[4] if (i + j) % 5 else A_ROCA[2])
for j in range(6): S.r(cx * T + 4 - j, cy * T + 14 + j, 12 + 2 * j, 1, A_CAMINO[1 + j % 2])

# sombras suaves bajo las copas (se oscurece la hierba de la casilla del tronco)
img_suelo = Image.fromarray(S.a, 'RGBA')
img_suelo.save(f'{kit.OUT}/suelo.png', optimize=True)
man['suelo'] = {'w': S.w, 'h': S.h, 'escala': 2}
print('suelo', S.w, 'x', S.h)

# =================================================================================================
# PIEZAS CON ALTURA (x2)
# =================================================================================================
def sombra_pie(lz, cx, cy, rx, ry):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= x < lz.w and 0 <= y < lz.h and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and not lz.a[y, x, 3]: lz.p(x, y, (20, 30, 16), 90)

def copa_ar(sem, ramp, ancho=36, alto=42, tronco=MADERA):
    """Árbol redondo de la lámina: racimos de hojas con luz arriba-izquierda, tronco corto."""
    r = np.random.default_rng(sem); lz = L(ancho, alto)
    cx = ancho // 2
    for y in range(alto - 13, alto - 2):
        ab = 2 + (1 if y > alto - 6 else 0)
        for x in range(cx - ab, cx + ab):
            k = (x - cx + ab) / (2 * ab); lz.p(x, y, tronco[4] if k < 0.3 else tronco[3] if k < 0.6 else tronco[2])
    lz.p(cx - 4, alto - 3, tronco[2]); lz.p(cx + 3, alto - 3, tronco[2])
    cyc, rad = (alto - 12) / 2 + 1, min(ancho / 2 - 3, (alto - 12) / 2)
    bolas = []
    for _ in range(18):
        a = r.uniform(0, 2 * math.pi); d = r.uniform(0, 1) ** 0.55
        bolas.append((cx + math.cos(a) * d * (rad - 5), cyc + math.sin(a) * d * (rad - 5), r.uniform(4.5, 7)))
    for (bx, by, rr) in sorted(bolas, key=lambda b: b[1] - b[0] * 0.25): disco(lz, bx, by, rr, ramp)
    lz.contorno()
    out = L(ancho + 4, alto + 3); sombra_pie(out, cx + 2, alto, ancho / 2 - 3, 3); out.pegar(lz, 2, 0); return out

def pino(sem, alto=48, ancho=28):
    r = np.random.default_rng(sem); lz = L(ancho, alto); cx = ancho / 2 - 0.5
    for y in range(alto - 7, alto - 1):
        lz.r(int(cx) - 1, y, 3, 1, MADERA[3]); lz.p(int(cx) + 1, y, MADERA[1])
    capas = 5
    for k in range(capas):
        top = 1 + k * (alto - 10) / capas * 0.92; bot = top + (alto - 10) / capas * 1.45
        for y in range(int(top), int(bot)):
            t = (y - top) / (bot - top); hw = 2 + t * (ancho / 2 - 2) * (0.55 + 0.45 * (k + 1) / capas)
            for x in range(int(cx - hw), int(cx + hw) + 1):
                u = (x - (cx - hw)) / (2 * hw)
                c = A_PINO[4] if u < 0.28 else A_PINO[3] if u < 0.55 else A_PINO[2] if u < 0.85 else A_PINO[1]
                if y >= bot - 2: c = A_PINO[1] if (x + y) % 3 else A_PINO[0]
                if u < 0.15 and t < 0.4: c = A_PINO[5]
                lz.p(x, y, c)
    lz.contorno()
    out = L(ancho + 4, alto + 3); sombra_pie(out, cx + 2, alto, ancho / 2 - 2, 3); out.pegar(lz, 2, 0); return out

def abedul(sem):
    r = np.random.default_rng(sem); ancho, alto = 30, 48; lz = L(ancho, alto); cx = ancho // 2
    for y in range(18, alto - 1):
        for x in range(cx - 2, cx + 2): lz.p(x, y, (236, 232, 220) if x < cx + 1 else (196, 190, 178))
        if r.random() < 0.3: lz.r(cx - 2 + int(r.integers(0, 3)), y, 2, 1, (40, 36, 34))
    for (bx, by, b2) in [(cx - 6, 24, -1), (cx + 6, 22, 1)]:
        for k in range(5): lz.p(cx + b2 * k, 28 - k, (220, 216, 204))
    bolas = [(cx + r.uniform(-8, 8), r.uniform(8, 20), r.uniform(4, 6.5)) for _ in range(14)]
    for (bx, by, rr) in sorted(bolas, key=lambda b: b[1]): disco(lz, bx, by, rr, A_AMAR)
    lz.contorno()
    out = L(ancho + 4, alto + 3); sombra_pie(out, cx + 2, alto, 7, 2.5); out.pegar(lz, 2, 0); return out

def roca_ar(sem, w=18, h=13):
    r = np.random.default_rng(sem); lz = L(w, h)
    for y in range(h):
        for x in range(w):
            d = ((x - w / 2 + 0.5) / (w / 2)) ** 2 + ((y - h / 2 - 0.5) / (h / 2)) ** 2
            if d > 1 + r.uniform(-0.12, 0.05): continue
            t = (x - w / 2) * -0.6 + (y - h / 2) * -1
            lz.p(x, y, A_ROCA[5] if t > 4 else A_ROCA[4] if t > 1 else A_ROCA[3] if t > -2 else A_ROCA[2] if t > -5 else A_ROCA[1])
    for _ in range(4):
        x, y = int(r.integers(2, w - 2)), int(r.integers(2, h - 2))
        if lz.a[y, x, 3]: lz.p(x, y, A_ROCA[1]); lz.p(x + 1, y + 1, A_ROCA[1])
    if r.random() < 0.6:
        for i in range(4): lz.p(3 + i, 1 + (i % 2), A_HIERBA[4])
    lz.contorno()
    out = L(w + 2, h + 2); sombra_pie(out, w / 2 + 1, h, w / 2, 2); out.pegar(lz, 1, 0); return out

def mata(sem, ramp=A_LIMA, frutos=None, w=20, h=15):
    r = np.random.default_rng(sem); lz = L(w, h)
    for _ in range(8): disco(lz, r.uniform(6, w - 6), r.uniform(6, h - 4), r.uniform(3.5, 5.5), ramp)
    if frutos:
        for _ in range(10):
            x, y = int(r.integers(3, w - 3)), int(r.integers(3, h - 3))
            if lz.a[y, x, 3]: lz.r(x, y, 2, 2, frutos); lz.p(x, y, (255, 200, 200))
    lz.contorno(); return lz

def juncos(sem):
    """Mata de espadañas de la lámina: hojas doradas y verdes en abanico y algunas mazorcas marrones."""
    r = np.random.default_rng(sem); lz = L(18, 20)
    HOJA = [(70, 96, 40), (104, 134, 48), (176, 150, 58), (214, 184, 70), (238, 214, 104)]
    for k in range(11):
        bx = 9 + r.uniform(-4, 4); top = r.uniform(2, 9); inc = (bx - 9) * 0.35 + r.uniform(-1, 1)
        c = HOJA[int(r.integers(0, 5))]
        for y in range(int(top), 19):
            t = (19 - y) / (19 - top)
            x = bx + inc * t * t
            lz.p(x, y, c if y > top + 1 else osc(c, 1.12) if max(c) < 220 else c)
            if t < 0.5: lz.p(x + 1, y, osc(c, 0.8))
    for k in range(int(r.integers(2, 4))):
        x = int(r.integers(5, 13)); top = int(r.integers(2, 6))
        lz.vl(x, top, 19 - top, (92, 118, 46)); lz.r(x - 1 + (k % 2), top - 1, 2, 5, (126, 74, 40)); lz.p(x, top - 1, (170, 110, 60))
    lz.contorno(); return lz

def menhir(sem, h=28):
    r = np.random.default_rng(sem); lz = L(14, h)
    for y in range(h):
        hw = 5 if y > 4 else 3 + y // 2
        for x in range(7 - hw, 7 + hw):
            u = (x - (7 - hw)) / (2 * hw)
            lz.p(x, y, A_ROCA[5] if u < 0.2 else A_ROCA[4] if u < 0.55 else A_ROCA[3] if u < 0.85 else A_ROCA[2])
    for _ in range(6):
        x, y = int(r.integers(3, 11)), int(r.integers(6, h - 3)); lz.p(x, y, A_ROCA[1])
    for i in range(6): lz.p(3 + i // 2, h - 3 - i, A_HIERBA[3]); lz.p(9 + i // 3, h - 2 - i // 2, A_HIERBA[4])
    lz.contorno()
    out = L(16, h + 2); sombra_pie(out, 8, h, 7, 2); out.pegar(lz, 1, 0); return out

def farol_oro():
    lz = L(12, 34)
    lz.r(4, 30, 4, 3, ORO[1]); lz.r(3, 32, 6, 2, ORO[0])
    lz.r(5, 10, 2, 21, ORO[2]); lz.vl(5, 10, 21, ORO[4])
    lz.r(2, 2, 8, 9, ORO[2]); lz.r(3, 3, 6, 7, LUZ[3]); lz.r(4, 4, 4, 5, LUZ[4]); lz.hl(2, 1, 8, ORO[1]); lz.r(4, 0, 4, 1, ORO[3])
    lz.vl(2, 2, 9, ORO[1]); lz.vl(9, 2, 9, ORO[0]); lz.hl(2, 10, 8, ORO[1])
    lz.contorno(); lz.luces.append((6, 6, 26)); return lz

def jardinera():
    lz = L(40, 18)
    lz.r(1, 8, 38, 9, A_ROCA[4]); lz.hl(1, 8, 38, A_ROCA[5]); lz.hl(1, 16, 38, A_ROCA[2]); lz.r(1, 14, 38, 2, A_ROCA[3])
    r = np.random.default_rng(5)
    for _ in range(9): disco(lz, r.uniform(5, 35), r.uniform(5, 8), r.uniform(3, 4.5), A_LIMA)
    for _ in range(16):
        x, y = int(r.integers(3, 37)), int(r.integers(2, 9)); f = FLORES[int(r.integers(len(FLORES)))]
        lz.r(x, y, 2, 2, f)
    lz.contorno(); return lz

def toldo(lz, x0, y0, w, h):
    for i in range(w):
        c = AZUL[2] if (i // 5) % 2 == 0 else CREMA_T[2]
        for j in range(h):
            cc = c if j < h - 2 else (AZUL[1] if c == AZUL[2] else CREMA_T[1])
            lz.p(x0 + i, y0 + j, cc)
        if (i // 5) % 2 == 0: lz.p(x0 + i, y0 + h, AZUL[1])
    lz.hl(x0, y0, w, CREMA_T[2] if True else AZUL[3])
    for i in range(0, w, 5): lz.p(x0 + i + 2, y0 + h + 1, AZUL[2] if (i // 5) % 2 == 0 else CREMA_T[1])

def puesto(lado):
    W, H = 80, 58; lz = L(W, H)
    for x in (2, W - 5):
        lz.r(x, 10, 3, H - 12, ORO[2]); lz.vl(x, 10, H - 12, ORO[4])
    toldo(lz, 0, 6, W, 13); lz.hl(0, 5, W, AZUL[0])
    # mostrador con género (pan, frutas, cajas)
    lz.r(5, 34, W - 10, 18, MADERA[3]); lz.hl(5, 34, W - 10, MADERA[5]); lz.hl(5, 51, W - 10, MADERA[1])
    for i in range(5, W - 5, 10): lz.vl(i, 35, 16, MADERA[2])
    r = np.random.default_rng(9 + lado)
    for k in range(7):
        x = 8 + k * 9
        tipo = k % 3
        if tipo == 0:
            lz.r(x, 29, 7, 5, (196, 130, 60)); lz.hl(x + 1, 28, 5, (230, 176, 96))
        elif tipo == 1:
            for (dx, dy, c) in [(0, 0, (200, 60, 50)), (3, 1, (232, 172, 52)), (5, -1, (120, 160, 50))]: lz.r(x + dx, 30 + dy, 3, 3, c)
        else:
            lz.r(x, 27, 7, 7, MADERA[4]); lz.hl(x, 27, 7, MADERA[5]); lz.vl(x + 3, 27, 7, MADERA[2])
    lz.r(5, 20, W - 10, 14, (56, 40, 30))
    for k in range(3):
        x = 10 + k * 22
        lz.r(x, 22, 16, 10, MADERA[2]); lz.hl(x, 22, 16, MADERA[4])
        for j in range(3): lz.r(x + 2 + j * 5, 24, 3, 6, [(220, 180, 90), (180, 80, 60), (150, 170, 70)][(j + k) % 3])
    lz.contorno(); return lz

def cornucopia():
    """La cornucopia dorada sobre un pórtico con estandarte azul y laurel, toldos a los lados y escalinata."""
    W, H = 140, 104; lz = L(W, H)
    # escalinata delante
    for k in range(3):
        lz.r(34 - k * 4, 92 + k * 4, 72 + k * 8, 4, A_ROCA[5 - k]); lz.hl(34 - k * 4, 92 + k * 4, 72 + k * 8, A_ROCA[5])
    # toldos laterales que bajan desde el cuerno
    for (x0, d) in ((4, 1), (96, -1)):
        for j in range(20):
            off = j * d * 0
            for i in range(40):
                c = AZUL[2] if (i // 5) % 2 == 0 else CREMA_T[2]
                if j > 16: c = AZUL[1] if c == AZUL[2] else CREMA_T[1]
                lz.p(x0 + i, 40 + j - (i if d == 1 else 39 - i) // 4, c)
    # pórtico de postes dorados
    for x in (20, 40, 98, 118):
        lz.r(x, 44, 4, 52, ORO[2]); lz.vl(x, 44, 52, ORO[4]); lz.vl(x + 3, 44, 52, ORO[1]); lz.r(x - 1, 94, 6, 3, ORO[1])
    lz.r(18, 44, 106, 4, ORO[3]); lz.hl(18, 44, 106, ORO[5]); lz.hl(18, 47, 106, ORO[1])
    # telón dorado y estandarte azul con laurel
    for x in range(44, 98):
        for y in range(48, 90):
            v = (x // 4) % 2
            lz.p(x, y, ORO[3] if v else ORO[2])
    lz.r(54, 52, 34, 30, AZUL[1]); lz.r(55, 53, 32, 28, AZUL[2]); lz.hl(54, 52, 34, ORO[4])
    for k in range(5): lz.p(54 + k * 8 + 2, 82, AZUL[1]); lz.p(54 + k * 8 + 3, 83, AZUL[1])
    for a in range(0, 180, 12):
        t = math.radians(a + 180)
        for s in (-1, 1):
            x = 71 + s * 9 * math.cos(math.radians(a * 0.9)) ; y = 70 - 9 * math.sin(math.radians(a * 0.9))
            lz.r(int(x), int(y), 2, 2, ORO[4]); lz.p(int(x) + s * 2, int(y) - 1, ORO[3])
    lz.r(70, 60, 3, 3, ORO[5])
    # cajas y sacos de suministros a los pies
    for (x, y) in [(24, 80), (32, 84), (104, 82), (112, 80), (26, 70)]:
        lz.r(x, y, 10, 9, MADERA[3]); lz.hl(x, y, 10, MADERA[5]); lz.vl(x + 5, y, 9, MADERA[1]); lz.hl(x, y + 8, 10, MADERA[1])
    # el cuerno: tubo curvo que se ensancha hacia la boca (izquierda) y acaba en punta enroscada (derecha)
    for k in range(0, 1000):
        t = k / 999
        x = 28 + t * 96; y = 36 - math.sin(t * math.pi) * 6 + t * t * -14 + (t > 0.85) * (t - 0.85) * -60
        r = 20 * (1 - t) ** 0.9 + 2.5
        for j in range(-int(r) - 1, int(r) + 2):
            for i in range(-2, 3):
                yy = y + j
                u = (j + r) / (2 * r)
                if abs(j) > r: continue
                c = ORO[5] if u < 0.18 else ORO[4] if u < 0.4 else ORO[3] if u < 0.68 else ORO[2] if u < 0.88 else ORO[1]
                lz.p(x + i, yy, c)
    # aros y relieve de laurel
    for t in (0.25, 0.45, 0.62):
        x = 28 + t * 96; y = 36 - math.sin(t * math.pi) * 6 - t * t * 14; r = 20 * (1 - t) ** 0.9 + 2.5
        for j in range(-int(r), int(r) + 1): lz.p(x, y + j, ORO[1]); lz.p(x + 1, y + j, ORO[5] if j < 0 else ORO[3])
    for k in range(6):
        lz.r(60 + k * 4, 30 - (k % 2) * 3, 3, 2, ORO[1])
    # boca abierta
    for j in range(-21, 22):
        for i in range(-7, 8):
            if (i / 7) ** 2 + (j / 21) ** 2 <= 1: lz.p(26 + i, 36 + j, ORO[1] if (i / 7) ** 2 + (j / 21) ** 2 > 0.6 else (70, 40, 20))
    lz.contorno()
    return lz

for k, (ramp, sem) in enumerate([(A_COPA, 1), (A_LIMA, 2), (A_COPA, 3), (A_LIMA, 4)]): guardar(f'arbol{k}', copa_ar(sem, ramp))
guardar('arbol_amarillo', copa_ar(5, A_AMAR)); guardar('arbol_naranja', copa_ar(6, A_NAR)); guardar('arbol_naranja2', copa_ar(7, A_NAR, 32, 38))
for k in range(3): guardar(f'pino{k}', pino(10 + k, 48 - k * 4, 28 - k * 2))
for k in range(2): guardar(f'abedul{k}', abedul(20 + k))
for k in range(3): guardar(f'roca{k}', roca_ar(30 + k, 18 - k * 3, 13 - k * 2))
guardar('arbusto0', mata(40)); guardar('arbusto1', mata(41, A_COPA)); guardar('bayas0', mata(42, A_COPA, (200, 40, 60))); guardar('bayas1', mata(43, A_LIMA, (120, 60, 170)))
for k in range(3): guardar(f'juncos{k}', juncos(50 + k))
for k in range(2): guardar(f'menhir{k}', menhir(60 + k, 28 + k * 6))
guardar('farol', farol_oro()); guardar('jardinera', jardinera())
guardar('puesto0', puesto(0)); guardar('puesto1', puesto(1))
guardar('cornucopia', cornucopia(), casillas=7)
cerrar('arena')
