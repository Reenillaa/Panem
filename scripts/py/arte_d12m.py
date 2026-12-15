"""Mapa del Distrito 12 (suelo de una pieza y piezas nuevas) con la calidad de DETALLE-04-mapa.png y el
aspecto de D12-collage.png. Los edificios y trastos siguen en public/arte/d12c (arte_collage.py).

Uso: python3 -I scripts/py/d12_plano.py && python3 -I scripts/py/arte_collage.py && python3 -I scripts/py/arte_d12m.py
Salida: public/arte/d12m/*.png + manifiesto.json

El suelo se pinta entero desde el plano: los materiales blandos (hierba, Pradera, tierra, barro de carbón,
suelo del bosque) se mezclan con bordes irregulares; los duros (adoquín con bordillo, losas, andén, muros,
ladera, agua) tienen su borde, y la hierba se come el borde de las piedras con matas que lo pisan. Las vías
se pintan seguidas, con traviesas, balasto y curvas. Sombras de contacto al pie de muros y edificios.
"""
import math, os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import *
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion

salida('d12m')
PL = json.load(open('src/game/d12.json'))
PLANO = PL['plano']; GH, GW = len(PLANO), len(PLANO[0])
def at(x, y): return PLANO[y][x] if 0 <= x < GW and 0 <= y < GH else 'T'
def osc2(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3])

# ---------------------------------------------------------------- rampas (D12-collage + DETALLE-04)
HIERBA12 = [(34, 52, 30), (50, 74, 34), (70, 96, 38), (94, 118, 44), (120, 140, 52), (150, 162, 64), (182, 184, 86)]
PRADERA = [(40, 66, 30), (62, 96, 34), (90, 128, 40), (122, 156, 46), (156, 180, 56), (190, 202, 76), (222, 222, 118)]
BOSQUE = [(18, 26, 22), (26, 38, 28), (36, 52, 32), (50, 66, 36), (66, 80, 42)]
TIERRA12 = [(58, 42, 32), (84, 62, 44), (108, 82, 58), (130, 100, 72), (150, 118, 86), (172, 140, 104)]
BARRO = [(20, 18, 22), (32, 28, 30), (44, 38, 38), (58, 50, 48), (74, 64, 58), (96, 86, 78)]
ADOQ12 = [(52, 50, 62), (78, 76, 90), (102, 100, 114), (122, 120, 132), (142, 140, 150), (170, 168, 174)]
LOSA12 = [(84, 78, 76), (124, 116, 110), (152, 144, 134), (170, 162, 150), (188, 180, 166), (210, 202, 186)]
TABLA = [(46, 32, 26), (76, 52, 38), (104, 74, 52), (128, 94, 64), (150, 114, 78), (176, 140, 98)]
ROCA = [(36, 32, 36), (58, 52, 56), (80, 74, 76), (104, 98, 96), (128, 120, 116), (156, 148, 140)]
MURO12 = [(48, 44, 48), (76, 72, 74), (102, 98, 98), (124, 120, 118), (146, 142, 136), (172, 166, 158)]
AGUA12 = [(18, 40, 58), (28, 62, 84), (40, 86, 108), (58, 112, 130), (96, 150, 160), (196, 228, 228)]
FLOR12 = [(244, 236, 210), (240, 204, 70), (232, 150, 150), (240, 170, 60), (200, 170, 230)]
T = 20
PW, PH = GW * T, GH * T
S = L(PW, PH)
g = np.random.default_rng(1212)
def px(m): return np.kron(m, np.ones((T, T), bool))

# ---------------------------------------------------------------- material de cada casilla (las cosas encima heredan el de alrededor)
BLANDOS = '.pk:c'
DUROS = '=_aRWS~v'
BASE = {}
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c in BLANDOS + DUROS: pass
        elif c == 'T': c = 'k' if y < 7 or y >= 60 or x < 2 or x >= 82 else '.'
        elif c in 'Fh': c = 'p'
        elif c == 'j': c = 'p'
        elif c == 'V': c = 'v'
        elif c == 'w': c = 'v'
        elif c == 'A': c = '.'
        else:
            vec = [at(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))]
            opts = [k for k in '.pk:c=_a' if k in vec]
            c = max(opts, key=lambda k: vec.count(k) + (0.5 if k in '.p' else 0)) if opts else '.'
            if c in '=_a' and at(x, y) == '#': c = c
        BASE[(x, y)] = c
def mb(chars):
    m = np.zeros((GH, GW), bool)
    for (x, y), c in BASE.items():
        if c in chars: m[y, x] = True
    return m

# material por píxel: los blandos con el borde desplazado por ruido (bordes orgánicos)
nx_ = gaussian_filter(g.random((PH // 2 + 1, PW // 2 + 1)), 2.2); ny_ = gaussian_filter(g.random((PH // 2 + 1, PW // 2 + 1)), 2.2)
nx_ = (nx_ - nx_.mean()) / nx_.std(); ny_ = (ny_ - ny_.mean()) / ny_.std()
YY, XX = np.mgrid[0:PH, 0:PW]
jx = np.kron(nx_, np.ones((2, 2)))[:PH, :PW] * 3.2; jy = np.kron(ny_, np.ones((2, 2)))[:PH, :PW] * 3.2
gx_ = np.clip(((XX + jx) // T).astype(int), 0, GW - 1); gy_ = np.clip(((YY + jy) // T).astype(int), 0, GH - 1)
CH = np.array([[BASE[(x, y)] for x in range(GW)] for y in range(GH)])
exacto = CH[np.clip(YY // T, 0, GH - 1), np.clip(XX // T, 0, GW - 1)]
movido = CH[gy_, gx_]
MAT = np.where(np.isin(exacto, list(BLANDOS)) & np.isin(movido, list(BLANDOS)), movido, exacto)

def ruido(sigma, sem):
    r = gaussian_filter(np.random.default_rng(sem).random((PH, PW)), sigma)
    return (r - r.min()) / (r.max() - r.min())
N1, N2, NF = ruido(10, 1), ruido(3, 2), np.random.default_rng(3).random((PH, PW))

def pintar_hierba(m, ramp, sem, flores=0.0, matas=True):
    idx = np.clip((N1 * 2.4 + 1.6 + (N2 - 0.5) * 1.6 + (NF - 0.5) * 0.9).round(), 0, len(ramp) - 1).astype(int)
    for k in range(len(ramp)): S.a[(idx == k) & m] = (*ramp[k], 255)
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(m)
    if matas:
        for i in r.choice(len(ys), len(ys) // 18):
            y, x = ys[i], xs[i]; k = idx[y, x]
            if k >= 2: S.p(x, y, ramp[min(k + 1, len(ramp) - 1)]); S.p(x, y - 1, ramp[min(k + 2, len(ramp) - 1)]); S.p(x + 1, y, ramp[k - 2])
    for i in r.choice(len(ys), int(len(ys) * flores / 60)):
        y, x = ys[i], xs[i]; f = FLOR12[int(r.integers(len(FLOR12)))]
        S.p(x, y, f); S.p(x + 1, y, osc2(f, 0.8)); S.p(x, y - 1, f); S.p(x, y + 1, ramp[1])
    return idx

def pintar_tierra(m, ramp, sem, motas=None, rodadas=False):
    r = np.random.default_rng(sem)
    idx = np.clip((N2 * 2.2 + 1.4 + (NF - 0.5) * 1.1 + (N1 - 0.5) * 1.2).round(), 0, len(ramp) - 1).astype(int)
    for k in range(len(ramp)): S.a[(idx == k) & m] = (*ramp[k], 255)
    ys, xs = np.nonzero(m)
    for i in r.choice(len(ys), len(ys) // 40):                                 # piedrecitas con luz
        y, x = ys[i], xs[i]; S.p(x, y, ramp[-1]); S.p(x + 1, y, ramp[2]); S.p(x, y + 1, ramp[0])
    if motas:
        for i in r.choice(len(ys), len(ys) // 25):
            y, x = ys[i], xs[i]; S.p(x, y, motas[int(r.integers(len(motas)))])

# ---------------------------------------------------------------- blandos
m_hierba = MAT == '.'; m_prad = MAT == 'p'; m_bosq = MAT == 'k'; m_tierra = MAT == ':'; m_carbon = MAT == 'c'
pintar_hierba(m_hierba, HIERBA12, 5, flores=0.25)
pintar_hierba(m_prad, PRADERA, 6, flores=1.2)
pintar_hierba(m_bosq, BOSQUE, 7, flores=0.0)
pintar_tierra(m_tierra, TIERRA12, 8, motas=[(40, 36, 38), (30, 28, 30)])
pintar_tierra(m_carbon, BARRO, 9, motas=[(150, 146, 150), (12, 10, 12), (110, 108, 116)])
# montoncitos de carbón brillante en el barro
r = np.random.default_rng(10)
ys, xs = np.nonzero(m_carbon)
for i in r.choice(len(ys), len(ys) // 260):
    y, x = ys[i], xs[i]
    for (dx, dy, c) in [(0, 0, (16, 14, 16)), (1, 0, (40, 38, 44)), (2, 0, (16, 14, 16)), (1, -1, (90, 88, 98)), (0, -1, (30, 28, 32))]: S.p(x + dx, y + dy, c)
# charcos en la tierra y el barro (reflejan el cielo del atardecer)
def charco(cx, cy, rx, ry, base):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d > 1 or not (0 <= x < PW and 0 <= y < PH): continue
            if d > 0.75: S.p(x, y, osc2(base, 0.55))
            else: S.p(x, y, (96, 104, 128) if y < cy - ry * 0.2 else (70, 78, 104))
    S.hl(cx - rx * 0.4, cy - ry * 0.4, max(2, rx * 0.5), (168, 160, 170)); S.p(cx + rx * 0.3, cy + 1, (140, 130, 150))
for (m, base, n) in ((m_tierra, TIERRA12[1], 1 / 900), (m_carbon, BARRO[1], 1 / 700)):
    ys, xs = np.nonzero(binary_erosion(m, iterations=7))
    for i in r.choice(len(ys), max(1, int(len(ys) * n / 10))):
        charco(xs[i], ys[i], r.uniform(4, 8), r.uniform(2, 3.5), base)

# ---------------------------------------------------------------- adoquín (Voronoi gris lavanda) con bordillo y cuneta
def cantos(mask, ramp, sem, sx=7, sy=6, junta=(40, 38, 48)):
    rr = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    cw, chh = PW // sx + 3, PH // sy + 3
    jx2 = rr.uniform(-2, 2, (chh, cw)); jy2 = rr.uniform(-1.6, 1.6, (chh, cw)); tono = rr.choice([2, 3, 3, 3, 4], (chh, cw))
    gx, gy = xs // sx, ys // sy
    d1 = np.full(len(xs), 1e9); d2 = np.full(len(xs), 1e9); best = np.zeros((len(xs), 2), int); cxb = np.zeros(len(xs)); cyb = np.zeros(len(xs))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx_, cy_ = gx + dx, gy + dy
            ok = (cx_ >= 0) & (cy_ >= 0)
            cx_c, cy_c = np.clip(cx_, 0, cw - 1), np.clip(cy_, 0, chh - 1)
            ccx = cx_c * sx + sx / 2 + jx2[cy_c, cx_c] + ((cy_c % 2) * sx / 2)
            ccy = cy_c * sy + sy / 2 + jy2[cy_c, cx_c]
            d = np.where(ok, np.hypot((xs - ccx) * 0.95, ys - ccy), 1e9)
            nuevo = d < d1
            d2 = np.where(nuevo, d1, np.minimum(d2, d))
            best[nuevo] = np.stack([cx_c, cy_c], 1)[nuevo]; cxb = np.where(nuevo, ccx, cxb); cyb = np.where(nuevo, ccy, cyb)
            d1 = np.where(nuevo, d, d1)
    t = tono[best[:, 1], best[:, 0]]
    t = np.clip(t + ((N1[ys, xs] - 0.5) * 2.2).round().astype(int), 1, 4)          # zonas más gastadas
    jn = (d2 - d1) < 1.2
    rel = (xs - cxb) + (ys - cyb)
    A = np.array(ramp)
    col = A[t]
    col = np.where((rel < -2.2)[:, None], A[np.minimum(t + 1, 5)], col)
    col = np.where((rel > 2.4)[:, None], A[t - 1], col)
    col = np.where(jn[:, None], np.array(junta), col)
    S.a[ys, xs, :3] = col; S.a[ys, xs, 3] = 255
    for i in rr.choice(len(ys), len(ys) // 700):                                    # musgo y carbonilla en las juntas
        if jn[i]: S.p(xs[i], ys[i], (70, 86, 40) if rr.random() < 0.5 else (24, 22, 26))
m_adoq = MAT == '='
cantos(m_adoq, ADOQ12, 11)
# bordillo: piedras alargadas claras donde el adoquín toca lo blando, y cuneta oscura por dentro
borde = m_adoq & ~binary_erosion(m_adoq, iterations=2) & binary_dilation(np.isin(MAT, list('.pk:c')), iterations=2)
ys, xs = np.nonzero(borde)
for y, x in zip(ys, xs):
    seg = ((x // 6) + (y // 6)) % 2
    S.a[y, x, :3] = MURO12[4] if seg else MURO12[3]
    if (x % 6 == 0 and m_adoq[max(0, y - 1), x] and m_adoq[min(PH - 1, y + 1), x]) or (y % 6 == 0 and m_adoq[y, max(0, x - 1)] and m_adoq[y, min(PW - 1, x + 1)]): S.a[y, x, :3] = MURO12[1]
cuneta = m_adoq & ~borde & binary_dilation(borde, iterations=1)
S.a[cuneta, :3] = (S.a[cuneta, :3] * 0.62).astype(np.uint8)
# charcos en los baches del empedrado
ys, xs = np.nonzero(binary_erosion(m_adoq, iterations=8))
for i in r.choice(len(ys), 22): charco(xs[i], ys[i], r.uniform(4, 7), r.uniform(2, 3), ADOQ12[2])

# ---------------------------------------------------------------- losas de la plaza y andén de tablas
m_losa = MAT == '_'
ys, xs = np.nonzero(m_losa)
for y, x in zip(ys, xs):
    f = y // 9; off = (f % 2) * 7
    i, j = (x + off) % 14, y % 9
    k = ((x + off) // 14 * 7 + f * 13) % 5
    c = LOSA12[1] if (i == 13 or j == 8) else LOSA12[5] if j == 0 else LOSA12[4] if i == 0 else LOSA12[[2, 3, 3, 4, 3][k]]
    if c not in (LOSA12[1],) and N1[y, x] > 0.72: c = osc2(c, 0.9)
    S.a[y, x] = (*c, 255)
for i in r.choice(len(ys), len(ys) // 500):
    S.p(xs[i], ys[i], LOSA12[0]); S.p(xs[i] + 1, ys[i], LOSA12[1])
m_and = MAT == 'a'
ys, xs = np.nonzero(m_and)
for y, x in zip(ys, xs):
    j = y % 5; seg = (x + (y // 5) * 13) // 22
    c = TABLA[1] if j == 4 else TABLA[4] if j == 0 else TABLA[3 if seg % 2 else 2]
    if (x + (y // 5) * 13) % 22 == 0: c = TABLA[0]
    S.a[y, x] = (*c, 255)
# borde del andén: canto de piedra hacia la vía
for y, x in zip(*np.nonzero(m_and & ~binary_erosion(m_and, iterations=2))): S.a[y, x, :3] = MURO12[3] if (x // 5) % 2 else MURO12[4]

# ---------------------------------------------------------------- muro de contención, escaleras y ladera de roca
def sillares(mask, ramp, sem, alto_fila=6, largo=10):
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        f = y // alto_fila; off = (f % 2) * (largo // 2)
        i, j = (x + off) % largo, y % alto_fila
        k = ((x + off) // largo * 7 + f * 11) % 5
        c = ramp[1] if (i == largo - 1 or j == alto_fila - 1) else ramp[5] if j == 0 else ramp[4] if i == 0 else ramp[[2, 3, 3, 4, 3][k]]
        if k == 0 and (x + y) % 7 == 0: c = (82, 104, 50)
        S.a[y, x] = (*c, 255)
m_muro = MAT == 'W'
sillares(m_muro, MURO12, 12)
for cy in range(GH):                                                       # albardilla clara y matas colgando
    for cx in range(GW):
        if at(cx, cy) != 'W': continue
        x0, y0 = cx * T, cy * T
        S.r(x0, y0, T, 3, MURO12[5]); S.hl(x0, y0 + 3, T, MURO12[1])
        for i in range(0, T, 3):
            if (i * 7 + cx) % 5 < 3: S.vl(x0 + i, y0 + 3, 1 + (i * 3 + cx) % 4, HIERBA12[2])
        for j in range(4):                                                   # sombra al pie, en el suelo de abajo
            for i in range(T):
                yy = y0 + T + j
                if yy < PH and at(cx, cy + 1) not in 'W#': S.a[yy, x0 + i, :3] = (S.a[yy, x0 + i, :3] * (0.55 + j * 0.1)).astype(np.uint8)
for cy in range(GH):
    for cx in range(GW):
        if at(cx, cy) != 'S': continue
        x0, y0 = cx * T, cy * T
        for j in range(T):
            k = j % 5
            c = MURO12[5] if k == 0 else MURO12[4] if k == 1 else MURO12[2] if k < 4 else MURO12[1]
            S.hl(x0, y0 + j, T, c)
        lado = at(cx - 1, cy) != 'S'
        if lado: S.r(x0, y0, 3, T, MURO12[2]); S.vl(x0, y0, T, MURO12[4])
        if at(cx + 1, cy) != 'S': S.r(x0 + T - 3, y0, 3, T, MURO12[1])
m_roca = MAT == 'R'
ys, xs = np.nonzero(m_roca)
rocas_n = ruido(2.2, 13)
for y, x in zip(ys, xs):
    ty = y % T
    v = rocas_n[y, x] * 2.2 + (1.6 if at(x // T, y // T - 1) != 'R' and ty < 6 else 0) - (ty / T) * 0.8 + (NF[y, x] - 0.5) * 0.6
    k = int(np.clip(round(v + 1), 0, 5))
    S.a[y, x] = (*ROCA[k], 255)
for _ in range(len(ys) // 50):                                             # grietas
    i = int(r.integers(len(ys))); y, x = ys[i], xs[i]
    for k in range(int(r.integers(3, 8))):
        if m_roca[min(PH - 1, y + k), min(PW - 1, x + (k // 3))]: S.p(x + (k // 3), y + k, ROCA[0])
borde_r = m_roca & ~binary_erosion(m_roca, iterations=2)
for y, x in zip(*np.nonzero(borde_r & binary_dilation(m_prad | m_hierba, iterations=2))):
    if (y // T) * T + 4 > y: S.p(x, y, PRADERA[3] if (x + y) % 3 else PRADERA[4])
for cy in range(GH):                                                       # la ladera cae en sombra sobre el barro
    for cx in range(GW):
        if at(cx, cy) == 'R' and at(cx, cy + 1) not in 'R#':
            for j in range(5):
                for i in range(T): S.a[(cy + 1) * T + j, cx * T + i, :3] = (S.a[(cy + 1) * T + j, cx * T + i, :3] * (0.5 + j * 0.1)).astype(np.uint8)

# ---------------------------------------------------------------- charca y arroyo
m_agua = MAT == '~'
ys, xs = np.nonzero(m_agua)
for y, x in zip(ys, xs):
    k = math.sin(x * 0.5 + y * 0.2) + math.sin(y * 0.37 - x * 0.15)
    c = AGUA12[3] if k > 1.2 else AGUA12[2] if k > -0.6 else AGUA12[1]
    if (y * 5 + x * 13) % 53 == 0: c = AGUA12[4]
    S.a[y, x] = (*c, 255)
orilla = m_agua & ~binary_erosion(m_agua, iterations=3)
S.a[orilla, :3] = (S.a[orilla, :3] * 0.7).astype(np.uint8)
fuera = binary_dilation(m_agua, iterations=3) & ~m_agua
for y, x in zip(*np.nonzero(fuera)): S.a[y, x, :3] = TIERRA12[1] if (x + y) % 3 else TIERRA12[2]
for y, x in zip(*np.nonzero(m_agua & ~binary_erosion(m_agua, iterations=1))):
    if (x + y) % 2: S.p(x, y, AGUA12[5])
for i in r.choice(len(ys), len(ys) // 140): S.hl(xs[i], ys[i], 3, AGUA12[4])

# ---------------------------------------------------------------- vía: balasto, traviesas, raíles; curvas en las esquinas
def esv(x, y): return at(x, y) in 'vwV'
m_via = np.zeros((PH, PW), bool)
for cy in range(GH):
    for cx in range(GW):
        if not esv(cx, cy): continue
        n, e, s_, w_ = esv(cx, cy - 1), esv(cx + 1, cy), esv(cx, cy + 1), esv(cx - 1, cy)
        if cy == 53 and cx == 6: n, w_ = True, False
        x0, y0 = cx * T, cy * T
        curva = (n or s_) and (e or w_)
        for j in range(T):
            for i in range(T):
                X, Y = x0 + i, y0 + j
                if curva:
                    ccx = x0 + (T if e else 0); ccy = y0 + (T if s_ else 0)
                    d = math.hypot(X - ccx, Y - ccy)
                    dentro = 0 <= d <= T + 0.5
                    if not dentro: continue
                    rad = d; ang = math.atan2(Y - ccy, X - ccx)
                    tr = (ang * 18 / math.pi) % 1 < 0.33
                    rail = abs(rad - 5) < 1 or abs(rad - 15) < 1
                elif e or w_:
                    tr = i % 5 < 2; rail = j in (4, 5, 14, 15)
                else:
                    tr = j % 5 < 2; rail = i in (4, 5, 14, 15)
                m_via[Y, X] = True
                c = (BARRO[3] if (X * 7 + Y * 3) % 5 else BARRO[4])
                if tr: c = TABLA[2] if (X + Y) % 4 else TABLA[1]
                if rail: c = MURO12[5] if ((Y if (e or w_) and not curva else X) % 2) else MURO12[3]
                S.a[Y, X] = (*c, 255)
borde_v = m_via & ~binary_erosion(m_via, iterations=1)
for y, x in zip(*np.nonzero(borde_v)):
    if (x + y) % 2: S.a[y, x, :3] = BARRO[2]

# ---------------------------------------------------------------- matas de hierba que pisan el borde de lo duro
m_blando_verde = m_hierba | m_prad
duro = np.isin(MAT, list('=_av'))
frontera = duro & binary_dilation(m_blando_verde, iterations=2)
ys, xs = np.nonzero(frontera)
for i in r.choice(len(ys), len(ys) // 4):
    y, x = ys[i], xs[i]
    ramp = PRADERA if m_prad[min(PH - 1, y + 3), x] or m_prad[max(0, y - 3), x] else HIERBA12
    h_ = int(r.integers(2, 5))
    for k in range(h_): S.p(x, y - k, ramp[min(6, 2 + k)])
    S.p(x - 1, y, ramp[1])

# ---------------------------------------------------------------- sombras de contacto al pie de los edificios y bajo los aleros
for e in PL['edificios']:
    for i in range(e['w'] * T + 4):
        for j in range(6):
            xx, yy = e['x'] * T + i - 2, (e['y'] + e['h']) * T + j
            if 0 <= xx < PW and yy < PH: S.a[yy, xx, :3] = (S.a[yy, xx, :3] * (0.5 + j * 0.09)).astype(np.uint8)

Image.fromarray(S.a, 'RGBA').save(f'{kit.OUT}/suelo.png', optimize=True)
man['suelo'] = {'w': S.w, 'h': S.h, 'escala': 2}
print('suelo', S.w, 'x', S.h)

# =================================================================================================
# PIEZAS
# =================================================================================================
for k in range(3): guardar(f'arbol{k}', arbol2(1200 + k * 7, HOJA_O, alto=82 + k * 3, ancho=62))
for k in range(2): guardar(f'arbolv{k}', arbol2(1230 + k * 7, HOJA_V, alto=80, ancho=60))
for k in range(3): guardar(f'bosque{k}', arbol2(1260 + k * 7, HOJA_OSC if k != 1 else [osc2(c, 0.8) for c in HOJA_O], alto=90, ancho=66))
for k in range(4):
    guardar(f'arbusto{k}', arbusto2(1300 + k, [HOJA_V, HOJA_O, HOJA_V, HOJA_OSC][k], 30, 24,
                                    [[(236, 150, 186), (246, 210, 96)], None, [(250, 246, 236), (200, 170, 230)], None][k]))
guardar('flores0', arbusto2(1310, HOJA_V, 22, 16, [(240, 204, 70), (250, 230, 140)]))
guardar('flores1', arbusto2(1311, HOJA_V, 22, 16, [(232, 150, 150), (244, 236, 210)]))

def tocon2():
    lz = L(24, 20)
    for y in range(6, 16):
        for x in range(4, 20):
            u = (x - 4) / 16
            lz.p(x, y, CORTEZA[4] if u < 0.2 else CORTEZA[3] if u < 0.55 else CORTEZA[2] if u < 0.85 else CORTEZA[1])
    for (x, d) in [(2, 1), (20, 1), (8, 0)]: lz.r(x, 13 - d, 3, 3 + d, CORTEZA[2])
    for y in range(2, 10):
        for x in range(4, 20):
            if ((x - 12) / 8) ** 2 + ((y - 6) / 3.6) ** 2 <= 1:
                rr_ = math.hypot((x - 12) / 8, (y - 6) / 3.6)
                lz.p(x, y, (204, 168, 112) if int(rr_ * 4) % 2 == 0 else (176, 136, 86))
    contorno_color(lz, (30, 22, 20)); sombra_pie(lz, 13, 16, 10, 2.5); return lz
guardar('tocon', tocon2())

def rocas():
    lz = L(26, 18); rr = np.random.default_rng(5)
    for (cx, cy, rx) in [(9, 10, 6), (17, 11, 5), (13, 7, 4)]: disco(lz, cx, cy, rx, ROCA[1:])
    contorno_color(lz, (26, 22, 26)); sombra_pie(lz, 14, 15, 11, 2.5); return lz
guardar('rocas', rocas())

def juncos():
    lz = L(20, 26); rr = np.random.default_rng(9)
    for i in range(9):
        x = 3 + i * 1.7; h = int(rr.integers(12, 22))
        linea(lz, x, 24, x + rr.uniform(-2, 2), 24 - h, HOJA_V[3 if i % 2 else 2], 1)
        if i % 3 == 0: lz.r(x + 0, 24 - h - 3, 2, 5, (110, 70, 40))
    contorno_color(lz, (20, 36, 30)); return lz
guardar('juncos', juncos())

# alambrada: postes de hormigón cada casilla, malla y espino arriba; el hueco con la malla rota y doblada
GRISP = [(60, 60, 64), (98, 98, 102), (136, 136, 138), (170, 168, 166), (204, 200, 194)]
def alambrada(hueco=False):
    lz = L(20, 46)
    for (x0, w) in ((0, 4),):
        lz.r(x0, 2, w, 42, GRISP[2]); lz.vl(x0, 2, 42, GRISP[3]); lz.vl(x0 + w - 1, 2, 42, GRISP[1]); lz.hl(x0, 2, w, GRISP[4])
    for y in (4, 8):
        for x in range(4, 20): lz.p(x, y + (1 if x % 4 == 2 else 0), GRISP[3])
        for x in range(5, 20, 4): lz.p(x, y - 1, GRISP[4]); lz.p(x, y + 1, GRISP[4])
    for y in range(12, 42):
        for x in range(4, 20):
            if (x + y) % 6 == 0 or (x - y) % 6 == 0:
                if hueco and 6 < x < 18 and y > 20: continue
                lz.p(x, y, GRISP[3] if (x + y) % 12 == 0 else GRISP[2])
    if hueco:
        for k in range(10): lz.p(6 + k, 21 + (k % 3), GRISP[4]); lz.p(7 + k, 22 + (k * 2) % 5, GRISP[2])
        linea(lz, 7, 42, 5, 30, GRISP[3], 1); linea(lz, 17, 42, 19, 31, GRISP[3], 1)
    lz.r(0, 42, 20, 2, (40, 36, 34))
    contorno_color(lz, (34, 30, 32)); return lz
guardar('alambrada', alambrada()); guardar('alambrada_hueco', alambrada(True))

# valla de madera con remates: una pieza por vecinos (N, E, S, O); poste siempre, travesaños hacia los vecinos
MADV = [(42, 30, 24), (84, 58, 40), (124, 88, 58), (156, 114, 74), (186, 144, 96), (214, 178, 126)]
for n in (0, 1):
    for e_ in (0, 1):
        for s_ in (0, 1):
            for o in (0, 1):
                lz = L(20, 40)
                if e_ or o:
                    x0, x1 = (0 if o else 9), (20 if e_ else 11)
                    for y in (26, 33):
                        lz.r(x0, y, x1 - x0, 3, MADV[3]); lz.hl(x0, y, x1 - x0, MADV[5]); lz.hl(x0, y + 2, x1 - x0, MADV[1])
                if n: lz.r(8, 0, 4, 22, MADV[2]); lz.vl(8, 0, 22, MADV[4]); lz.vl(11, 0, 22, MADV[1])
                if s_: lz.r(8, 30, 4, 10, MADV[2]); lz.vl(8, 30, 10, MADV[4])
                lz.r(7, 20, 6, 18, MADV[3]); lz.vl(7, 20, 18, MADV[4]); lz.vl(12, 20, 18, MADV[1]); lz.r(7, 19, 6, 2, MADV[5]); lz.p(9, 22, MADV[1])
                contorno_color(lz, (34, 24, 20))
                guardar(f'valla{n}{e_}{s_}{o}', lz)

def verja12(abierta):
    lz = L(48, 54)
    for x in (0, 42):
        lz.r(x, 6, 6, 46, GRISP[2]); lz.vl(x, 6, 46, GRISP[3]); lz.vl(x + 5, 6, 46, GRISP[1]); lz.r(x - 1, 3, 8, 4, GRISP[3]); lz.hl(x - 1, 3, 8, GRISP[4])
    if not abierta:
        lz.r(6, 10, 36, 2, HIERRO[2]); lz.r(6, 44, 36, 2, HIERRO[2]); lz.r(6, 27, 36, 2, HIERRO[2])
        for x in range(8, 42, 4): lz.r(x, 8, 2, 40, HIERRO[2]); lz.p(x, 7, HIERRO[4]); lz.vl(x, 9, 38, HIERRO[3])
        lz.r(21, 24, 6, 8, (150, 120, 60)); lz.r(22, 25, 4, 3, (200, 170, 90)); lz.p(23, 29, O)
        linea(lz, 6, 12, 41, 43, HIERRO[1], 1)
    else:
        for (x, d) in ((7, 1), (39, -1)):
            for k in range(6): lz.r(x + d * k, 10 + k, 2, 34, HIERRO[2] if k % 2 else HIERRO[3])
    contorno_color(lz, (26, 22, 26)); sombra_pie(lz, 24, 52, 22, 2)
    return lz
guardar('verja', verja12(False)); guardar('verja_abierta', verja12(True))

def palanca12():
    lz = L(20, 30)
    lz.r(4, 20, 12, 7, HIERRO[1]); lz.hl(4, 20, 12, HIERRO[3])
    linea(lz, 10, 21, 14, 5, HIERRO[2], 2); lz.r(12, 2, 5, 5, (196, 60, 48)); lz.p(13, 3, (236, 120, 100))
    contorno_color(lz, (26, 22, 26)); sombra_pie(lz, 10, 27, 8, 2); return lz
guardar('palanca', palanca12())

cerrar('d12m')
