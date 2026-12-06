"""Arte del Distrito 10 con el aspecto de D10-ganaderia.png (lámina del propietario).

Uso: python3 -I scripts/py/d10_plano.py && python3 -I scripts/py/arte_d10.py
Salida: public/arte/d10/*.png + manifiesto.json

Fila 1 (exterior): el suelo se pinta de una pieza desde el plano (hierba verde viva, pasto seco amarillo,
caminos de tierra clara, losas beis del pueblo, muros de sillar claro con su cara, escaleras, arena del
picadero, mosaico del toro, andén y vía). Encima, piezas sueltas: vacas, artemisas, pinos, árboles de copa
redonda, rocas grises, vallas de troncos, cancela con el letrero del toro, abrevadero con bomba, comederos,
pacas, dianas, saltos, estandartes azules y la puerta de la muralla con torres y estandartes rojos.
Edificios de sillar claro con chapa azul oxidada, chimeneas humeantes y ventanas encendidas; Ayuntamiento
con cúpula y tejado verde; establo y granero de tablas; puestos de toldo azul y blanco.
Filas 2 y 3 (interiores): paredes de revoque con vigas, de sillar con pilastras y de tablas; suelos de
tablas, losas y paja; muebles. Fila 4: capas de «horca» y «lana» para las viñetas de trabajo.
"""
import math, os, sys, json
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import *
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion

salida('d10')
PL = json.load(open('src/game/d10.json'))
PLANO = PL['plano']; GH, GW = len(PLANO), len(PLANO[0])
def at(x, y): return PLANO[y][x] if 0 <= x < GW and 0 <= y < GH else 'T'
def osc2(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3])

# ---------------------------------------------------------------- rampas medidas en D10-ganaderia.png
HIERBA = [(36, 66, 34), (58, 98, 40), (86, 132, 44), (118, 160, 50), (150, 184, 58), (184, 204, 78), (214, 222, 116)]
PASTO = [(112, 92, 56), (160, 130, 76), (194, 160, 94), (214, 182, 110), (230, 198, 124), (242, 216, 150)]
TIERRA = [(124, 92, 60), (180, 136, 90), (210, 164, 110), (226, 182, 128), (238, 198, 146), (248, 214, 166)]
LOSA = [(118, 100, 92), (168, 144, 126), (200, 174, 148), (214, 190, 162), (228, 206, 178), (242, 224, 198)]
SILLAR = [(72, 60, 52), (134, 116, 98), (180, 162, 136), (206, 190, 160), (224, 210, 180), (242, 232, 208)]
ROCA = [(40, 42, 48), (70, 70, 78), (102, 98, 104), (134, 128, 128), (164, 158, 152), (196, 190, 180)]
CHAPA = [(34, 48, 66), (58, 82, 108), (84, 116, 142), (110, 144, 166), (140, 170, 188), (180, 204, 212)]
OXIDO = [(110, 52, 30), (160, 82, 42), (196, 110, 58), (218, 140, 80)]
VERDE_T = [(28, 62, 66), (44, 96, 96), (66, 132, 126), (92, 164, 152), (132, 194, 174), (184, 222, 202)]
AZUL = [(26, 30, 62), (42, 50, 104), (58, 70, 142), (80, 94, 174), (110, 124, 196)]
ORO = [(140, 92, 28), (198, 146, 40), (236, 194, 70), (250, 226, 126)]
ROJO = [(96, 28, 24), (154, 46, 38), (196, 68, 50), (224, 104, 68)]
MAD = [(42, 30, 24), (92, 62, 40), (140, 96, 56), (176, 122, 66), (204, 154, 86), (230, 196, 120)]
ARENA = [(146, 108, 70), (196, 152, 98), (224, 182, 122), (238, 200, 144), (248, 216, 166)]
HOJA = [(20, 50, 36), (32, 76, 40), (52, 104, 44), (84, 136, 48), (124, 166, 54), (166, 194, 66), (206, 216, 110)]
PINO = [(14, 38, 32), (22, 56, 40), (34, 78, 48), (50, 100, 56), (74, 122, 64)]
SALVIA = [(64, 80, 74), (98, 118, 104), (132, 152, 132), (166, 184, 158), (198, 212, 184)]
HENO = [(116, 84, 30), (172, 130, 40), (212, 170, 56), (234, 202, 84), (248, 228, 130)]
LANA = [(150, 140, 130), (196, 188, 178), (224, 218, 208), (242, 238, 230), (254, 252, 246)]
VACA = [(110, 106, 102), (184, 178, 170), (222, 216, 206), (242, 238, 230), (254, 252, 246)]
MANCHA = [(70, 36, 24), (124, 66, 40), (164, 96, 58), (192, 124, 80)]
AGUA = [(24, 70, 98), (40, 108, 140), (64, 148, 176), (120, 196, 214), (220, 244, 246)]
FLOR = [(250, 246, 236), (236, 150, 186), (246, 196, 214), (214, 110, 160), (250, 214, 96)]
BLANCO = [(140, 140, 140), (196, 196, 194), (224, 224, 220), (242, 242, 238), (254, 254, 252)]
VERDE_V = [(30, 80, 46), (46, 112, 62), (64, 142, 78), (96, 172, 104)]          # letrero del veterinario

T = 20

# =================================================================================================
# SUELO (fila 1)
# =================================================================================================
PW, PH = GW * T, GH * T
S = L(PW, PH)
g = np.random.default_rng(1001)
def px(m): return np.kron(m, np.ones((T, T), bool))
def dentro(x, y): return 13 <= x <= 46 and 14 <= y <= 46

# tipo de suelo de cada casilla: los objetos toman el del vecindario
SUELOS = '.y:=r'
BASE = {}
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c in 'Wem_|,': pass
        elif c == '#': c = '=' if dentro(x, y) else '.'
        elif c == 'T': c = 'y' if (y < 2 and x < 47) else '.'
        elif c in 'HAV': c = ':'
        elif c == 'X' or (c in 'fK' and y == 8): c = 'y'
        elif c not in SUELOS:
            vec = [at(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            c = max(list(SUELOS), key=lambda k: vec.count(k) + (0.4 if k == '.' else 0) + (2 if k == 'r' and c in 'OoS' else 0))
            if vec.count(c) == 0: c = '=' if dentro(x, y) else '.'
        BASE[(x, y)] = c
def base(x, y): return BASE.get((x, y), '.')
def mb(chars):
    m = np.zeros((GH, GW), bool)
    for (x, y), c in BASE.items():
        if c in chars: m[y, x] = True
    return m

# ---------------------------------------------------------------- hierba verde y pasto seco: manchas suaves y briznas
campo = gaussian_filter(g.random((PH, PW)), 12); campo = (campo - campo.min()) / (campo.max() - campo.min())
fino = g.random((PH, PW))
sombra = np.zeros((GH, GW), float)
for y in range(GH):
    for x in range(GW):
        c = at(x, y); sombra[y, x] = 1.0 if c == 'T' else 0.6 if c in 'np' else 0
sombra = gaussian_filter(np.kron(sombra, np.ones((T, T))), 7)
verde = px(mb('.,')); seco = px(mb('y'))
mezcla = (gaussian_filter(seco.astype(float), 4) + (g.random((PH, PW)) - 0.5) * 0.5) > 0.5
seco, verde = (seco | verde) & mezcla, (seco | verde) & ~mezcla
idx = np.clip((campo * 2.4 + 2.4 - sombra * 2.0 + (fino - 0.5) * 1.2).round(), 0, 6).astype(int)
for k in range(7): S.a[(idx == k) & verde] = (*HIERBA[k], 255)
idy = np.clip((campo * 2.0 + 2.2 - sombra * 1.6 + (fino - 0.5) * 1.3).round(), 0, 5).astype(int)
for k in range(6): S.a[(idy == k) & seco] = (*PASTO[k], 255)
for _ in range(PW * PH // 26):                                  # briznas
    x, y = int(g.integers(PW)), int(g.integers(2, PH))
    if verde[y, x]:
        k = idx[y, x]
        if k >= 1: S.p(x, y, HIERBA[min(k + 1, 6)]); S.p(x, y - 1, HIERBA[min(k + 2, 6)])
    elif seco[y, x]:
        k = idy[y, x]
        if k >= 1: S.p(x, y, PASTO[min(k + 1, 5)]); S.p(x, y - 1, PASTO[min(k + 1, 5)]); S.p(x + 1, y - 2, PASTO[5])
for _ in range(PW * PH // 240):                                 # matojos
    x, y = int(g.integers(1, PW - 1)), int(g.integers(3, PH))
    if verde[y, x] and idx[y, x] >= 2:
        k = idx[y, x]; S.p(x, y, HIERBA[k - 2]); S.p(x - 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x + 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x, y - 2, HIERBA[min(k + 2, 6)])
    elif seco[y, x] and g.random() < 0.6:                       # matas verdosas en el pasto
        for (i, j) in ((0, 0), (-1, -1), (1, -1), (0, -2), (-2, 0), (2, 0)):
            S.p(x + i, y + j, [(120, 128, 70), (146, 150, 82), (96, 104, 58)][(i + j) % 3])
for _ in range(PW * PH // 900):                                 # piedrecitas en el pasto
    x, y = int(g.integers(PW)), int(g.integers(PH))
    if seco[y, x]: S.r(x, y, 2, 2, ROCA[3]); S.p(x, y, ROCA[5]); S.p(x + 1, y + 1, ROCA[1])

def florecilla(x, y, f):
    S.p(x, y, f); S.p(x - 1, y, osc2(f, 0.85)); S.p(x + 1, y, osc2(f, 0.85)); S.p(x, y - 1, f); S.p(x, y + 1, osc2(f, 0.7)); S.p(x, y, (250, 220, 90))
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        n = int(g.integers(5, 9)) if c == ',' else (1 if base(x, y) == '.' and c != 'T' and g.random() < 0.18 else 0)
        for _ in range(n):
            florecilla(x * T + int(g.integers(2, T - 2)), y * T + int(g.integers(2, T - 2)), FLOR[int(g.integers(len(FLOR)))])

# ---------------------------------------------------------------- caminos de tierra, losas del pueblo, arena
def tierra(mask, ramp, sem):
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    n = gaussian_filter(r.random((PH, PW)), 3)
    n = (n - n.min()) / (n.max() - n.min())
    for y, x in zip(ys, xs):
        k = 2 + int(n[y, x] * 2.6) + (1 if r.random() < 0.08 else 0) - (1 if r.random() < 0.06 else 0)
        S.a[y, x] = (*ramp[max(1, min(len(ramp) - 1, k))], 255)
    for _ in range(len(ys) // 60):                              # guijarros
        i = int(r.integers(len(ys))); y, x = ys[i], xs[i]
        S.r(x, y, 2, 1, ramp[0]); S.p(x, y - 1, ramp[-1])
cam = px(mb(':')); are = px(mb('r'))
tierra(cam, TIERRA, 3); tierra(are, ARENA, 4)
# huellas de pezuñas y de carro en el camino del pasto
for y in range(GH):
    for x in range(GW):
        if base(x, y) == ':' and y < 12:
            for k in range(3):
                S.r(x * T + 5 + k * 4, y * T + 6 + (k * 7) % 12, 2, 2, TIERRA[1])

def losas_filas(mask, ramp, alto, ancho_min, ancho_max, sem):
    """Losas rectangulares en hileras al tresbolillo, con junta oscura, luz arriba y alguna mancha."""
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    fila = ys // alto
    lim = {}
    for f in np.unique(fila):
        acc = [-int(r.integers(0, ancho_max))]
        while acc[-1] < PW: acc.append(acc[-1] + int(r.integers(ancho_min, ancho_max + 1)))
        lim[f] = np.array(acc)
    tono = {}
    for y, x, f in zip(ys, xs, fila):
        b = lim[f]; k = np.searchsorted(b, x, side='right') - 1
        x0 = b[k]; x1 = b[k + 1]; y0 = f * alto
        key = (f, k)
        if key not in tono: tono[key] = int(r.choice([2, 3, 3, 3, 4, 4]))
        t = tono[key]
        esq = (x in (x0, x1 - 1)) and (y in (y0, y0 + alto - 1))
        if y == y0 + alto - 1 or x == x1 - 1 or esq: c = ramp[1]
        elif y == y0 or x == x0: c = ramp[min(t + 1, 5)]
        elif y == y0 + alto - 2: c = ramp[t - 1]
        else:
            c = ramp[t]
            if (x * 7 + y * 13 + k) % 29 == 0: c = ramp[t - 1]
            if (x * 5 + y * 3 + k) % 41 == 0: c = ramp[min(t + 1, 5)]
        S.a[y, x] = (*c, 255)
pla = px(mb('='))
losas_filas(pla, LOSA, 8, 10, 16, 5)
for (m, ramp, verde_) in ((cam, TIERRA, True), (pla, LOSA, True), (are, ARENA, False)):
    borde = m & ~binary_erosion(m)
    S.a[borde & pla] = (*LOSA[0], 255)
    fuera = binary_dilation(m, iterations=2) & ~m & px(mb('.,'))
    ys, xs = np.nonzero(fuera)
    for y, x in zip(ys, xs):
        if g.random() < 0.35: S.p(x, y, HIERBA[1])
    ys, xs = np.nonzero(borde & ~pla)
    for y, x in zip(ys, xs):
        if g.random() < 0.10: S.p(x, y, HIERBA[4]); S.p(x, y - 1, HIERBA[5]); S.p(x + 1, y, HIERBA[3])
ys, xs = np.nonzero(pla)
for y, x in zip(ys, xs):                                       # hierbajos entre las losas
    if g.random() < 0.003: S.p(x, y, HIERBA[3]); S.p(x + 1, y - 1, HIERBA[4])

# mosaico del toro: losas oscuras con cenefa dorada y la cabeza del toro
TORO = ['X.........X', 'XX.......XX', '.XX.....XX.', '..XXXXXXX..', 'XXXXXXXXXXX', '.XXXXXXXXX.',
        '..XoXXXoX..', '..XXXXXXX..', '...XXXXX...', '...XXXXX...', '....XXX....']
def toro(lz, x, y, c, ojo=None, esc=1):
    for j, fila in enumerate(TORO):
        for i, ch in enumerate(fila):
            if ch == '.': continue
            cc = c if ch == 'X' else (ojo or osc2(c, 0.5))
            lz.r(x + i * esc, y + j * esc, esc, esc, cc)
ms = [(x, y) for (x, y), c in BASE.items() if c == 'm']
mx0, my0 = min(x for x, _ in ms) * T, min(y for _, y in ms) * T
mw, mh = (max(x for x, _ in ms) + 1) * T - mx0, (max(y for _, y in ms) + 1) * T - my0
S.r(mx0, my0, mw, mh, (84, 80, 84))
for j in range(mh):
    for i in range(mw):
        xx, yy = mx0 + i, my0 + j
        if i % 6 == 5 or j % 6 == 5: S.p(xx, yy, (62, 58, 64))
        elif (i // 6 + j // 6) % 3 == 0: S.p(xx, yy, (96, 92, 96))
for i in range(2, mw - 2):
    for yy in (my0 + 3, my0 + mh - 4):
        if i % 6 < 4: S.p(mx0 + i, yy, ORO[2])
for j in range(2, mh - 2):
    for xx in (mx0 + 3, mx0 + mw - 4):
        if j % 6 < 4: S.p(xx, my0 + j, ORO[2])
toro(S, mx0 + mw // 2 - 11, my0 + mh // 2 - 11, ORO[2], (84, 80, 84), 2)
S.r(mx0, my0, mw, 1, LOSA[0]); S.r(mx0, my0 + mh - 1, mw, 1, LOSA[0])

# andén: losas grises claras y franja amarilla junto a la vía
GRISA = [(60, 60, 66), (110, 108, 112), (150, 148, 150), (176, 174, 174), (198, 196, 194), (222, 220, 214)]
and_ = px(mb('_'))
ys, xs = np.nonzero(and_)
for y, x in zip(ys, xs):
    i, j = x % 10, y % 10
    c = GRISA[1] if (i == 9 or j == 9) else GRISA[4] if (i == 0 or j == 0) else GRISA[3 if ((x // 10) * 3 + (y // 10) * 5) % 4 else 2]
    S.a[y, x] = (*c, 255)
for y in range(GH):
    for x in range(GW):
        if base(x, y) == '_' and at(x + 1, y) == '|':
            S.r(x * T + T - 4, y * T, 3, T, (222, 196, 96)); S.vl(x * T + T - 1, y * T, T, GRISA[0])
        if at(x, y) != '|': continue
        x0, y0 = x * T, y * T
        for j in range(T):
            for i in range(T):
                S.p(x0 + i, y0 + j, GRISA[1 + ((i * 7 + j * 3 + x0) % 5 == 0) + ((i + j) % 4 == 0)])
        for j in range(0, T, 5):
            S.r(x0 + 1, y0 + j, T - 2, 3, MAD[2]); S.hl(x0 + 1, y0 + j, T - 2, MAD[3]); S.hl(x0 + 1, y0 + j + 2, T - 2, MAD[1])
        for rx in (4, 14):
            S.r(x0 + rx, y0, 2, T, GRISA[4]); S.vl(x0 + rx, y0, T, GRISA[5]); S.vl(x0 + rx + 2, y0, T, GRISA[0])

# ---------------------------------------------------------------- muros de sillar: albardilla arriba y cara de bloques
def es_muro(x, y): return at(x, y) in 'WH'
def bloques(x0, y0, w, h, sem, alto=6, largo=10):
    r = np.random.default_rng(sem)
    for j in range(h):
        f = (y0 + j) // alto; off = (f % 2) * (largo // 2)
        for i in range(w):
            xx = x0 + i; yy = y0 + j
            ii = (xx + off) % largo; jj = yy % alto
            k = ((xx + off) // largo * 7 + f * 11) % 5
            c = SILLAR[1] if (ii == largo - 1 or jj == alto - 1) else SILLAR[5] if jj == 0 else SILLAR[4] if ii == 0 else SILLAR[3 if k else 2]
            if k == 0 and (xx * 3 + yy) % 13 == 0: c = (110, 134, 70)
            S.p(xx, yy, c)
for y in range(GH):
    for x in range(GW):
        if at(x, y) != 'W': continue
        x0, y0 = x * T, y * T
        cara = not es_muro(x, y + 1)
        alto_cap = 7 if cara else T
        # albardilla: losas grandes vistas desde arriba
        for j in range(alto_cap):
            for i in range(T):
                c = SILLAR[4] if (i + x0) % 14 else SILLAR[2]
                if not cara: c = SILLAR[1] if (y0 + j) % 10 == 9 else SILLAR[5] if (y0 + j) % 10 == 0 else SILLAR[4] if i < T // 2 else SILLAR[3]
                if j == 0 and not es_muro(x, y - 1): c = SILLAR[5]
                if (i == 0 and not es_muro(x - 1, y)) or (i == T - 1 and not es_muro(x + 1, y)): c = SILLAR[1]
                if not cara and (i in (0, T - 1)): c = O if (i == 0 and not es_muro(x - 1, y)) or (i == T - 1 and not es_muro(x + 1, y)) else c
                if not cara and i in (1, T - 2): c = SILLAR[2]
                S.p(x0 + i, y0 + j, c)
        if cara:
            S.hl(x0, y0 + alto_cap, T, SILLAR[1])
            bloques(x0, y0 + alto_cap + 1, T, T - alto_cap - 2, x * 7 + y)
            S.hl(x0, y0 + T - 1, T, O)
            for i in range(T):                                    # sombra del muro sobre lo de abajo
                for j in range(4):
                    yy = y0 + T + j
                    if yy < PH: S.a[yy, x0 + i, :3] = (S.a[yy, x0 + i, :3] * (0.62 + j * 0.09)).astype(np.uint8)
# escaleras de piedra
for y in range(GH):
    for x in range(GW):
        if at(x, y) != 'e': continue
        x0, y0 = x * T, y * T
        for k in range(4):
            yy = y0 + k * 5
            S.r(x0, yy, T, 5, SILLAR[3]); S.hl(x0, yy, T, SILLAR[5]); S.hl(x0, yy + 4, T, SILLAR[1])
        if at(x - 1, y) != 'e': S.vl(x0, y0, T, SILLAR[1])
        if at(x + 1, y) != 'e': S.vl(x0 + T - 1, y0, T, SILLAR[1])

# ---------------------------------------------------------------- sombras al pie de árboles, rocas, edificios y torres
def sombra_elipse(cx, cy, rx, ry, k=0.72):
    for j in range(int(cy - ry), int(cy + ry) + 1):
        for i in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= i < PW and 0 <= j < PH and ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1:
                S.a[j, i, :3] = (S.a[j, i, :3] * k).astype(np.uint8)
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c in 'npTM': sombra_elipse(x * T + T / 2 + 2, y * T + T - 2, 12 if c != 'T' else 14, 5)
        elif c in 'vE': sombra_elipse(x * T + T / 2, y * T + T - 2, 13, 4, 0.8)
for e in PL['edificios']:
    for i in range(e['w'] * T):
        for j in range(5):
            xx, yy = e['x'] * T + i + 3, (e['y'] + e['h']) * T + j
            if xx < PW and yy < PH: S.a[yy, xx, :3] = (S.a[yy, xx, :3] * (0.66 + j * 0.07)).astype(np.uint8)

Image.fromarray(S.a, 'RGBA').save(f'{kit.OUT}/suelo.png', optimize=True)
man['suelo'] = {'w': S.w, 'h': S.h, 'escala': 2}
print('suelo', S.w, 'x', S.h)

# texturas sueltas para las viñetas de los trabajos
def textura(nombre, ramp, sem, paja=False):
    lz = L(64, 64, envolver=True); r = np.random.default_rng(sem)
    lz.r(0, 0, 64, 64, ramp[2])
    for _ in range(1400):
        x, y = int(r.integers(64)), int(r.integers(64)); lz.p(x, y, ramp[int(r.integers(1, 4))])
    if paja:
        for _ in range(160):
            x, y = int(r.integers(64)), int(r.integers(64)); l = int(r.integers(3, 7)); d = int(r.choice([-1, 1]))
            for k in range(l): lz.p(x + k, y + (k * d) // 3, HENO[int(r.integers(2, 5))])
    guardar(nombre, lz, textura=True)
textura('suelo_pasto', PASTO, 7)

#### PIEZAS

# =================================================================================================
# PIEZAS CON ALTURA (fila 1): se guardan x2 y se apoyan en el borde de abajo de su huella
# =================================================================================================
def sombra_pie(lz, cx, cy, rx, ry):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= x < lz.w and 0 <= y < lz.h and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and not lz.a[y, x, 3]: lz.p(x, y, (20, 30, 16), 90)

# árboles de copa redonda, pinos, rocas, artemisas, arbustos con flores
for k in range(3): guardar(f'arbol{k}', arbol(1000 + k * 37, HOJA, alto=66 + k * 3, ancho=54))

def pino(sem, alto=50):
    lz = L(30, alto); r = np.random.default_rng(sem); cx = 15
    lz.r(cx - 2, alto - 10, 4, 9, MAD[2]); lz.vl(cx - 2, alto - 10, 9, MAD[3])
    pisos = 5
    for p in range(pisos):
        yb = alto - 9 - p * (alto - 14) // pisos; ancho = 13 - p * 2
        for j in range(9):
            ww = int(ancho * (j + 2) / 10)
            for i in range(-ww, ww + 1):
                t = (i + ww) / (2 * ww + 1)
                c = PINO[4] if t < 0.22 else PINO[3] if t < 0.5 else PINO[2] if t < 0.8 else PINO[1]
                if j == 8 and r.random() < 0.4: c = PINO[1]
                lz.p(cx + i, yb - 8 + j, c)
    lz.p(cx, 1, PINO[4])
    lz.contorno(); return lz
guardar('pino', pino(5))
guardar('pino1', pino(9, 44))

def roca(sem, ancho=28, alto=22):
    lz = L(ancho, alto); r = np.random.default_rng(sem)
    bolas = [(r.uniform(8, ancho - 8), r.uniform(9, alto - 7), r.uniform(5, 8)) for _ in range(4)]
    for (bx, by, rr) in sorted(bolas, key=lambda b: b[1]):
        for y in range(int(by - rr), int(by + rr) + 1):
            for x in range(int(bx - rr * 1.2), int(bx + rr * 1.2) + 1):
                d = ((x - bx) / (rr * 1.2)) ** 2 + ((y - by) / rr) ** 2
                if d > 1 or not (0 <= x < ancho and 0 <= y < alto - 1): continue
                t = (-(x - bx) * 0.6 - (y - by)) / rr
                c = ROCA[5] if t > 0.8 else ROCA[4] if t > 0.2 else ROCA[3] if t > -0.4 else ROCA[2]
                if d > 0.82 and t < 0: c = ROCA[1]
                lz.p(x, y, c)
    for _ in range(6):                                          # grietas y musgo
        x, y = int(r.uniform(4, ancho - 4)), int(r.uniform(4, alto - 4))
        if lz.a[y, x, 3]: lz.p(x, y, ROCA[1]); lz.p(x + 1, y + 1, ROCA[1])
    for _ in range(5):
        x, y = int(r.uniform(4, ancho - 4)), int(r.uniform(2, alto // 2))
        if lz.a[y, x, 3]: lz.p(x, y, HIERBA[3]); lz.p(x + 1, y, HIERBA[4])
    lz.contorno(); return lz
for k in range(3): guardar(f'roca{k}', roca(40 + k * 7, 30 if k == 2 else 26, 24 if k == 2 else 20))

def salvia(sem):
    lz = L(24, 16); r = np.random.default_rng(sem)
    for _ in range(9): disco(lz, r.uniform(6, 18), r.uniform(7, 11), r.uniform(3, 5), SALVIA)
    for _ in range(14):
        x, y = int(r.uniform(3, 21)), int(r.uniform(2, 9))
        if lz.a[y + 1, x, 3]: lz.p(x, y, SALVIA[4]); lz.p(x, y + 1, SALVIA[3])
    lz.contorno(); return lz
for k in range(2): guardar(f'salvia{k}', salvia(60 + k))

def matorral(sem, flor):
    lz = L(28, 22); r = np.random.default_rng(sem)
    for _ in range(10): disco(lz, r.uniform(7, 21), r.uniform(8, 15), r.uniform(4, 6.5), HOJA)
    for _ in range(14):
        x, y = int(r.integers(5, 23)), int(r.integers(4, 16))
        if lz.a[y, x, 3]: lz.p(x, y, flor[2]); lz.p(x + 1, y, flor[1]); lz.p(x, y + 1, flor[1])
    lz.contorno(); return lz
guardar('flores0', matorral(31, [(150, 56, 96), (214, 110, 160), (246, 196, 214)]))
guardar('flores1', matorral(37, [(170, 150, 150), (236, 230, 220), (255, 252, 246)]))

# vacas: blanco roto con manchas canela, morro rosado, cuernos cortos (de lado; la otra mira al revés)
def vaca(sem, enferma=False, comiendo=False):
    lz = L(36, 28); r = np.random.default_rng(sem)
    cuerpo = VACA if not enferma else [(110, 106, 100), (170, 164, 156), (200, 194, 184), (216, 210, 200), (228, 224, 214)]
    mancha = MANCHA if not enferma else [(96, 70, 56), (140, 104, 84), (170, 134, 112), (190, 156, 132)]
    # patas
    for x in (8, 12, 22, 26):
        lz.r(x, 19, 3, 7, cuerpo[2]); lz.vl(x + 2, 19, 7, cuerpo[1]); lz.r(x, 25, 3, 2, (60, 50, 46))
    # cuerpo
    for y in range(8, 21):
        for x in range(5, 30):
            if ((x - 17.5) / 12.6) ** 2 + ((y - 14) / 6.8) ** 2 > 1: continue
            t = (y - 8) / 12
            c = cuerpo[4] if t < 0.2 else cuerpo[3] if t < 0.55 else cuerpo[2] if t < 0.85 else cuerpo[1]
            lz.p(x, y, c)
    # manchas
    for (mx, my, mr) in [(r.uniform(9, 14), r.uniform(10, 14), r.uniform(2.5, 4)), (r.uniform(18, 24), r.uniform(9, 13), r.uniform(3, 4.5)), (r.uniform(14, 26), r.uniform(14, 18), r.uniform(2, 3))]:
        for y in range(int(my - mr), int(my + mr) + 1):
            for x in range(int(mx - mr), int(mx + mr) + 1):
                if (x - mx) ** 2 + (y - my) ** 2 <= mr * mr and lz.a[y, x, 3]:
                    lz.p(x, y, mancha[3] if y < my - mr / 2 else mancha[2] if y < my + mr / 2 else mancha[1])
    # ubre y cola
    lz.r(19, 20, 5, 2, (236, 170, 170)); lz.p(20, 22, (220, 140, 140)); lz.p(22, 22, (220, 140, 140))
    lz.vl(30, 10, 9, cuerpo[1]); lz.r(29, 18, 3, 3, mancha[1])
    # cabeza
    hy = 14 if comiendo else (9 if not enferma else 13)
    for y in range(hy - 3, hy + 6):
        for x in range(0, 9):
            if ((x - 4) / 4.4) ** 2 + ((y - hy - 1) / 4.8) ** 2 <= 1: lz.p(x, y, cuerpo[3] if x > 2 else cuerpo[2])
    lz.r(0, hy + 3, 5, 3, (226, 160, 150)); lz.p(1, hy + 4, (150, 80, 80)); lz.p(3, hy + 4, (150, 80, 80))
    lz.r(3, hy - 1, 4, 3, mancha[2])                                       # mancha del ojo
    lz.p(4, hy, O)
    lz.r(5, hy - 4, 2, 2, (236, 226, 200)); lz.p(6, hy - 5, (200, 186, 150))   # cuerno
    lz.r(7, hy - 2, 3, 2, cuerpo[2])                                      # oreja
    if comiendo:
        for (x, y) in [(1, hy + 7), (3, hy + 8), (5, hy + 7)]: lz.p(x, y, HIERBA[4])
    lz.contorno()
    if enferma:
        for (x, y) in [(3, 2), (9, 4), (14, 1), (6, 6)]: lz.p(x, y, (40, 40, 40))   # moscas
    return lz
def espejo(lz):
    o = L(lz.w, lz.h); o.a = lz.a[:, ::-1].copy(); o.luces = [(lz.w - x, y, r) for (x, y, r) in lz.luces]; return o
guardar('vaca0', vaca(1)); guardar('vaca1', espejo(vaca(2))); guardar('vaca2', vaca(3, comiendo=True))
guardar('vaca3', espejo(vaca(4, comiendo=True)))
guardar('vaca_enferma', vaca(5, enferma=True))

# vallas de troncos: tramo horizontal y poste de tramo vertical (con el larguero visto desde arriba)
def valla_h():
    lz = L(20, 22)
    for y in (7, 14):
        lz.r(0, y, 20, 3, MAD[3]); lz.hl(0, y, 20, MAD[5]); lz.hl(0, y + 2, 20, MAD[1])
    lz.r(8, 2, 4, 19, MAD[3]); lz.vl(8, 2, 19, MAD[4]); lz.vl(11, 2, 19, MAD[1]); lz.hl(8, 2, 4, MAD[5])
    lz.contorno(); return lz
def valla_v():
    lz = L(20, 40)
    lz.r(8, 0, 4, 26, MAD[3]); lz.vl(8, 0, 26, MAD[5]); lz.vl(11, 0, 26, MAD[1])   # larguero que sube al poste de detrás
    lz.r(7, 20, 6, 19, MAD[3]); lz.vl(7, 20, 19, MAD[4]); lz.vl(12, 20, 19, MAD[1]); lz.hl(7, 20, 6, MAD[5])
    lz.contorno(); return lz
guardar('valla_h', valla_h()); guardar('valla_v', valla_v())

def valla_capitolio(cartel=False):
    """Malla metálica nueva, postes grises con remate, y el cartel del Capitolio."""
    lz = L(20, 44)
    for y in range(0, 32):
        for x in range(7, 13):
            if (x + y) % 4 == 0 or (x - y) % 4 == 0: lz.p(x, y, (150, 156, 164))
    lz.r(8, 24, 4, 19, HIERRO[3]); lz.vl(8, 24, 19, HIERRO[4]); lz.vl(11, 24, 19, HIERRO[1]); lz.r(7, 23, 6, 2, HIERRO[2])
    lz.vl(10, 0, 26, HIERRO[2])
    if cartel:
        lz.r(1, 26, 18, 11, O); lz.r(2, 27, 16, 9, (236, 232, 220)); lz.r(3, 28, 5, 5, (180, 40, 40)); lz.r(4, 29, 3, 3, (226, 176, 76))
        for yy in (29, 31, 33): lz.hl(9, yy, 8, (90, 86, 86))
    lz.contorno(); return lz
guardar('valla_capitolio', valla_capitolio()); guardar('valla_capitolio_cartel', valla_capitolio(True))

def cancela():
    """Cancela del rancho (4 casillas): dos postes con tornapuntas, travesaño y el letrero del toro colgado."""
    W, H = 80, 70; lz = L(W, H)
    for x in (8, 66):
        lz.r(x, 14, 7, H - 14, MAD[3]); lz.vl(x, 14, H - 14, MAD[4]); lz.vl(x + 6, 14, H - 14, MAD[1]); lz.vl(x + 1, 14, H - 14, MAD[5])
    lz.r(2, 10, W - 4, 7, MAD[3]); lz.hl(2, 10, W - 4, MAD[5]); lz.hl(2, 16, W - 4, MAD[1]); lz.hl(2, 11, W - 4, MAD[4])
    linea(lz, 15, 30, 26, 17, MAD[2], 3); linea(lz, 65, 30, 54, 17, MAD[2], 3)
    for x in (30, 49): lz.vl(x, 17, 6, HIERRO[2])
    lz.r(24, 22, 32, 18, O); lz.r(25, 23, 30, 16, MAD[1]); lz.r(26, 24, 28, 14, (96, 60, 40)); lz.hl(26, 24, 28, (128, 84, 56))
    toro(lz, 34, 26, ORO[2], (96, 60, 40))
    lz.contorno(); return lz
guardar('cancela', cancela())

def comedero():
    lz = L(22, 18)
    lz.r(1, 7, 20, 10, MAD[3]); lz.hl(1, 7, 20, MAD[5]); lz.hl(1, 12, 20, MAD[1]); lz.vl(1, 7, 10, MAD[2]); lz.vl(20, 7, 10, MAD[1])
    for x in (2, 18): lz.r(x, 15, 2, 3, MAD[1])
    r = np.random.default_rng(3)
    for _ in range(80):
        x, y = int(r.uniform(2, 20)), int(r.uniform(2, 9))
        if abs(x - 11) / 9 + (9 - y) / 8 < 1.3: lz.p(x, y, HENO[int(r.integers(1, 5))])
    lz.contorno(); return lz
guardar('comedero', comedero())

def heno(ancho=22):
    lz = L(ancho, 18); r = np.random.default_rng(ancho)
    lz.r(1, 3, ancho - 2, 14, HENO[2]); lz.hl(1, 3, ancho - 2, HENO[4]); lz.r(1, 4, ancho - 2, 3, HENO[3])
    for _ in range(ancho * 4):
        x, y = int(r.integers(1, ancho - 1)), int(r.integers(4, 16)); lz.p(x, y, HENO[int(r.integers(1, 5))])
    for x in (ancho // 3, 2 * ancho // 3): lz.vl(x, 3, 14, (120, 70, 40)); lz.vl(x + 1, 3, 14, (160, 100, 56))
    lz.hl(1, 16, ancho - 2, HENO[0])
    lz.contorno(); return lz
guardar('heno', heno()); guardar('heno2', heno(40))

def abrevadero():
    """Pila de piedra redonda con bomba de hierro y el caño echando agua (lámina, fila 2)."""
    lz = L(30, 36)
    cx, cy = 15, 26
    for y in range(cy - 8, cy + 9):
        for x in range(1, 29):
            d = ((x - cx) / 13.5) ** 2 + ((y - cy) / 8) ** 2
            if d > 1: continue
            if d > 0.55: c = SILLAR[4] if y < cy - 2 else SILLAR[3] if y < cy + 4 else SILLAR[2]
            else: c = AGUA[2] if (x + y) % 5 else AGUA[3]
            lz.p(x, y, c)
    for y in range(cy, cy + 9):                                            # cara de la pila
        for x in range(2, 28):
            if ((x - cx) / 13.5) ** 2 + ((y - cy) / 8) ** 2 <= 1 and ((x - cx) / 13.5) ** 2 + ((y - cy - 3) / 6) ** 2 > 1:
                lz.p(x, y, SILLAR[2] if (x // 5 + y // 3) % 2 else SILLAR[3])
    lz.r(20, 2, 4, 24, HIERRO[2]); lz.vl(20, 2, 24, HIERRO[3]); lz.r(19, 1, 6, 3, HIERRO[1])
    lz.r(13, 6, 8, 3, HIERRO[2]); lz.hl(13, 6, 8, HIERRO[3])
    linea(lz, 24, 4, 28, 0, HIERRO[1], 2)
    for y in range(9, 22): lz.p(14, y, AGUA[4] if y % 3 else AGUA[3])
    lz.contorno(); return lz
guardar('abrevadero', abrevadero())

def farola():
    """Farola negra de la lámina: pie con basa, fuste y farol cuadrado encendido."""
    lz = L(14, 46)
    lz.r(3, 40, 8, 5, HIERRO[1]); lz.hl(3, 40, 8, HIERRO[3])
    lz.r(5, 14, 4, 27, HIERRO[1]); lz.vl(5, 14, 27, HIERRO[3])
    lz.r(2, 2, 10, 13, O); lz.r(3, 3, 8, 10, LUZ[3]); lz.r(4, 4, 3, 4, LUZ[4]); lz.hl(3, 12, 8, LUZ[1])
    lz.r(1, 0, 12, 3, HIERRO[1]); lz.hl(2, 0, 10, HIERRO[3])
    lz.luces.append((7, 8, 30))
    lz.contorno(); return lz
guardar('farola', farola())

def banco():
    lz = L(24, 18)
    lz.r(1, 3, 22, 3, MAD[3]); lz.hl(1, 3, 22, MAD[5]); lz.r(1, 9, 22, 4, MAD[3]); lz.hl(1, 9, 22, MAD[5]); lz.hl(1, 12, 22, MAD[1])
    for x in (3, 19): lz.r(x, 13, 2, 5, MAD[1]); lz.r(x, 5, 2, 4, MAD[2])
    lz.contorno(); return lz
guardar('banco', banco())

def jardinera():
    lz = L(20, 20); r = np.random.default_rng(11)
    lz.r(1, 10, 18, 9, MAD[3]); lz.hl(1, 10, 18, MAD[5]); lz.hl(1, 14, 18, MAD[2]); lz.hl(1, 18, 18, MAD[1])
    for _ in range(7): disco(lz, r.uniform(4, 16), r.uniform(5, 9), r.uniform(2.5, 4), HOJA)
    for _ in range(10):
        x, y = int(r.uniform(3, 17)), int(r.uniform(2, 9))
        if lz.a[y, x, 3]: lz.p(x, y, FLOR[int(r.integers(1, 4))])
    lz.contorno(); return lz
guardar('jardinera', jardinera())

def tablon():
    lz = L(40, 34)
    for x in (4, 33): lz.r(x, 12, 3, 22, MAD[2]); lz.vl(x, 12, 22, MAD[3])
    lz.r(0, 0, 40, 24, O); lz.r(1, 1, 38, 22, MAD[3]); lz.r(3, 3, 34, 18, (110, 80, 52))
    for (x, y, w, h, c) in [(5, 5, 9, 11, (236, 228, 206)), (16, 4, 10, 8, (226, 214, 186)), (28, 6, 7, 12, (240, 234, 214)), (17, 13, 9, 6, (230, 210, 170))]:
        lz.r(x, y, w, h, c); lz.p(x + w // 2, y, (180, 40, 40))
        for k in range(y + 2, y + h - 1, 2): lz.hl(x + 1, k, w - 2, (130, 120, 110))
    toro(lz, 6, 7, (90, 70, 50))
    lz.contorno(); return lz
guardar('tablon', tablon())

def diana():
    lz = L(22, 28)
    linea(lz, 5, 27, 9, 12, MAD[2], 2); linea(lz, 17, 27, 13, 12, MAD[2], 2); linea(lz, 11, 27, 11, 16, MAD[1], 2)
    cx, cy = 11, 10
    for y in range(0, 21):
        for x in range(0, 22):
            d = math.hypot(x - cx, y - cy)
            if d > 9.5: continue
            k = int(d / 2.4)
            c = [(248, 220, 120), (230, 110, 50), (248, 214, 150), (226, 120, 60)][min(3, k)]
            if d > 8.6: c = (170, 90, 40)
            lz.p(x, y, c)
    lz.contorno(); return lz
guardar('diana', diana())

def saltos():
    lz = L(26, 18)
    for x in (2, 21): lz.r(x, 2, 3, 16, (230, 230, 226)); lz.vl(x + 2, 2, 16, (160, 160, 170)); lz.r(x - 1, 16, 5, 2, (120, 120, 130))
    for y in (6, 11):
        for x in range(5, 21): lz.r(x, y, 1, 3, AZUL[3] if (x // 4) % 2 else (240, 240, 236))
    lz.contorno(); return lz
guardar('saltos', saltos())

def estandarte(alto=48, poste=True, color=AZUL, borde=ORO):
    lz = L(18, alto)
    if poste: lz.r(8, 0, 2, alto, MAD[2]); lz.vl(8, 0, alto, MAD[4]); lz.r(7, 0, 4, 2, ORO[2])
    y0 = 3; bh = 26
    lz.r(2, y0, 14, 2, ORO[1]); lz.hl(2, y0, 14, ORO[3])
    for y in range(y0 + 2, y0 + bh):
        for x in range(3, 15):
            if y > y0 + bh - 6 and abs(x - 8.5) < (y - (y0 + bh - 6)) * 1.2: continue
            c = color[2]
            if x in (3, 14): c = borde[2]
            elif x == 4: c = color[3]
            elif x == 13: c = color[1]
            lz.p(x, y, c)
    for k in range(5): lz.p(3 + k, y0 + bh - 5 + k, borde[2]); lz.p(14 - k, y0 + bh - 5 + k, borde[2])
    toro(lz, 4, y0 + 7, borde[2], color[1], 1) if False else None
    for j, fila in enumerate(['X.....X', 'XX...XX', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '.X.X.X.', '..XXX..', '..XXX..']):
        for i, ch in enumerate(fila):
            if ch == 'X': lz.p(5 + i, y0 + 7 + j, borde[2])
    lz.contorno(); return lz
guardar('estandarte', estandarte())

def palanca():
    lz = L(20, 22)
    lz.r(4, 14, 12, 6, HIERRO[1]); lz.hl(4, 14, 12, HIERRO[3])
    linea(lz, 10, 15, 14, 3, HIERRO[2], 2); lz.r(13, 1, 4, 4, ROJO[2])
    lz.contorno(); return lz
guardar('palanca', palanca())

def verja(abierta):
    lz = L(40, 40)
    for x in (1, 36): lz.r(x, 4, 4, 35, HIERRO[1]); lz.vl(x, 4, 35, HIERRO[3]); lz.r(x - 1, 2, 6, 3, HIERRO[2])
    if not abierta:
        lz.r(5, 8, 31, 2, HIERRO[2]); lz.r(5, 30, 31, 2, HIERRO[2])
        for x in range(7, 35, 4): lz.r(x, 6, 2, 30, HIERRO[2]); lz.p(x, 5, HIERRO[3])
        lz.r(18, 18, 5, 6, (180, 150, 70)); lz.p(20, 20, O)
    else:
        for x in (5, 32): lz.r(x, 8, 3, 26, HIERRO[2])
    lz.contorno(); return lz
guardar('verja', verja(False)); guardar('verja_abierta', verja(True))

def cartel_cuarentena():
    lz = L(22, 32)
    lz.r(10, 12, 3, 20, MAD[2]); lz.vl(10, 12, 20, MAD[4])
    lz.r(0, 0, 22, 16, O); lz.r(1, 1, 20, 14, (236, 228, 206)); linea(lz, 4, 3, 16, 12, (190, 40, 40), 2); linea(lz, 16, 3, 4, 12, (190, 40, 40), 2)
    lz.contorno(); return lz
guardar('cartel_cuarentena', cartel_cuarentena())

def barril():
    lz = L(16, 20)
    for y in range(1, 19):
        ww = 6 + (1 if 3 < y < 16 else 0)
        for x in range(8 - ww, 8 + ww):
            lz.p(x, y, MAD[4] if x < 6 else MAD[3] if x < 11 else MAD[2])
    for y in (4, 14): lz.hl(2, y, 12, HIERRO[2])
    lz.r(3, 1, 10, 2, MAD[1])
    lz.contorno(); return lz
guardar('barril', barril())

def cajas():
    lz = L(22, 20)
    for (x, y, w, h) in [(1, 7, 12, 12), (10, 2, 11, 10)]:
        lz.r(x, y, w, h, MAD[3]); lz.hl(x, y, w, MAD[5]); lz.vl(x, y, h, MAD[4]); lz.hl(x, y + h - 1, w, MAD[1])
        linea(lz, x + 1, y + 1, x + w - 2, y + h - 2, MAD[2], 1)
    lz.contorno(); return lz
guardar('cajas', cajas())

def saco(hoja=True):
    lz = L(16, 18)
    for y in range(3, 17):
        for x in range(2, 14):
            if ((x - 8) / 6.2) ** 2 + ((y - 11) / 7) ** 2 <= 1 or (y < 6 and 5 < x < 11):
                lz.p(x, y, (232, 214, 170) if x < 7 else (214, 194, 148) if x < 11 else (184, 162, 120))
    lz.hl(5, 5, 6, (150, 120, 80))
    if hoja: lz.vl(8, 9, 5, (70, 120, 60)); lz.r(5, 9, 3, 2, (100, 150, 70)); lz.r(9, 10, 3, 2, (100, 150, 70))
    lz.contorno(); return lz
guardar('saco', saco())
print('piezas del campo', len(man))

#### EDIFICIOS

# =================================================================================================
# EDIFICIOS (fila 1): sillar claro, chapa azul con óxido, chimeneas humeantes, ventanas encendidas,
# puertas dobles de madera, macizos de flores; establo y granero de tablas; Ayuntamiento con cúpula
# =================================================================================================
ED = {e['id']: e for e in PL['edificios']}

def sillar(lz, x0, y0, w, h, ramp=SILLAR, sem=0, alto=6, largo=11):
    r = np.random.default_rng(sem)
    tonos = {}
    for j in range(h):
        yy = y0 + j; f = (yy - y0) // alto; off = (f % 2) * (largo // 2) + (sem % 5)
        for i in range(w):
            xx = x0 + i; ii = (i + off) % largo; jj = (yy - y0) % alto
            key = (f, (i + off) // largo)
            if key not in tonos: tonos[key] = int(r.choice([2, 3, 3, 3, 4]))
            t = tonos[key]
            c = ramp[1] if (ii == largo - 1 or jj == alto - 1) else ramp[min(5, t + 1)] if jj == 0 else ramp[t]
            if jj == alto - 2 and ii < largo - 1: c = ramp[t - 1]
            lz.p(xx, yy, c)

def chapa(lz, x0, y0, w, h, ramp=CHAPA, sem=0, oxido=True):
    """Chapa ondulada vista de frente: costillas verticales, juntas entre planchas, cumbrera y alero oscuro;
    regueros y manchas de óxido como en la lámina."""
    r = np.random.default_rng(sem)
    for j in range(h):
        for i in range(w):
            k = i % 5; t = j / max(1, h - 1)
            c = ramp[4] if k == 0 else ramp[1] if k == 4 else ramp[3] if t < 0.45 else ramp[2]
            lz.p(x0 + i, y0 + j, c)
    for yy in range(y0 + 15, y0 + h - 6, 15):
        lz.hl(x0, yy, w, ramp[0]); lz.hl(x0, yy + 1, w, ramp[4])
    if oxido:
        for _ in range(max(2, w * h // 520)):                         # manchas de óxido con sus regueros
            x = x0 + int(r.integers(3, w - 6)); y = y0 + int(r.integers(4, max(5, h - 12)))
            ww = int(r.integers(3, 7))
            for i in range(ww):
                hh = int(r.integers(2, 4))
                for j in range(hh): lz.p(x + i, y + j - (1 if i in (0, ww - 1) else 0), OXIDO[2] if j == 0 else OXIDO[1])
                if r.random() < 0.5:
                    for k in range(int(r.integers(3, 10))):
                        if y + hh + k < y0 + h - 3: lz.p(x + i, y + hh + k, OXIDO[1] if k < 3 else OXIDO[0])
            lz.p(x + 1, y, OXIDO[3])
    lz.r(x0, y0, w, 3, ramp[3]); lz.hl(x0, y0, w, ramp[5]); lz.hl(x0, y0 + 3, w, ramp[0])
    lz.r(x0, y0 + h - 3, w, 3, ramp[0]); lz.hl(x0, y0 + h - 1, w, O)
    lz.vl(x0, y0, h, O); lz.vl(x0 + w - 1, y0, h, O); lz.hl(x0, y0, w, O)

def humo(lz, x, y):
    for (dx, dy, rr) in [(0, 8, 3.5), (3, 4, 4.2), (-1, 0, 3.4)]:
        disco(lz, x + dx, y + dy, rr, [(176, 176, 180), (210, 210, 214), (232, 232, 236), (246, 246, 248), (255, 255, 255)])

def chimenea10(lz, x, y, h=18, con_humo=True):
    lz.r(x - 1, y, 11, h, O)
    sillar(lz, x, y + 3, 9, h - 3, SILLAR, x * 3 + y, 4, 5)
    lz.r(x - 2, y, 13, 4, O); lz.r(x - 1, y + 1, 11, 2, SILLAR[4]); lz.hl(x - 1, y + 1, 11, SILLAR[5])
    if con_humo: humo(lz, x + 4, y - 11)

def puerta_doble(lz, x, y, w=18, h=30):
    puerta(lz, x, y, w, h, False, MAD)
    lz.vl(x + w // 2, y + 1, h - 1, O)
    lz.r(x + w // 2 - 3, y + h // 2, 2, 2, ORO[2]); lz.r(x + w // 2 + 2, y + h // 2, 2, 2, ORO[2])

def macizo(lz, x, y, w=16, flor=None):
    r = np.random.default_rng(x * 7 + y)
    for _ in range(w // 3 + 2): disco(lz, x + r.uniform(3, w - 3), y + r.uniform(4, 7), r.uniform(2.6, 4.2), HOJA)
    for _ in range(w):
        xx, yy = int(x + r.uniform(2, w - 2)), int(y + r.uniform(1, 8))
        if 0 <= xx < lz.w and 0 <= yy < lz.h and lz.a[yy, xx, 3]: lz.p(xx, yy, (flor or FLOR)[int(r.integers(1, 4))] if flor is None else flor)

def zocalo10(lz, W, H):
    for x in range(1, W - 1):
        for y in range(H - 5, H - 1):
            lz.p(x, y, SILLAR[1] if (x + (y // 2) * 4) % 9 == 0 or y == H - 2 else SILLAR[2])
    lz.hl(0, H - 1, W, O)

def base_casa(W, H, techo=12, alero=48, sem=0, ramp=SILLAR, roof=CHAPA, oxido=True):
    lz = L(W, H)
    sillar(lz, 1, alero - 2, W - 2, H - alero + 2, ramp, sem)
    for xx in (1, W - 6):                                          # esquinales más claros
        for k, y in enumerate(range(alero, H - 5, 6)):
            ww = 5 if k % 2 == 0 else 4
            xa = xx if xx == 1 else W - 1 - ww
            lz.r(xa, y, ww, 5, ramp[5]); lz.hl(xa, y + 5, ww, ramp[1])
    lz.vl(0, alero, H - alero, O); lz.vl(W - 1, alero, H - alero, O)
    chapa(lz, 0, techo, W, alero - techo, roof, sem, oxido)
    lz.sombrear(1, alero, W - 2, 4, 0.6); lz.sombrear(1, alero + 4, W - 2, 2, 0.84)
    zocalo10(lz, W, H)
    return lz

H_ED, ALERO = 104, 50
PIEDRAS = [SILLAR, [(70, 64, 60), (128, 120, 112), (170, 162, 150), (194, 186, 172), (212, 206, 192), (232, 228, 216)],
           [(76, 60, 46), (140, 114, 86), (186, 156, 118), (210, 182, 140), (226, 202, 162), (242, 224, 190)]]
def casa10(w, door, sem, ventanas=None, extra=None, piedra=SILLAR, jard=False):
    W = w * T; lz = base_casa(W, H_ED, 14, ALERO, sem, ramp=piedra)
    chimenea10(lz, (sem * 13) % (W - 30) + 10, 8, 16)
    puerta_doble(lz, door * T + 1, H_ED - 36, 18, 31)
    cols = ventanas if ventanas is not None else [c for c in range(w) if abs(c - door) >= 2][:2]
    for c in cols: ventana(lz, c * T + 3, ALERO + 12, 14, 14, True, False, jard)
    if extra in ('flores', 'barril'):
        for xx in (door * T - 15, door * T + 22):
            if 1 <= xx <= W - 17: macizo(lz, xx, H_ED - 14, 17)
    if extra == 'barril':
        xx = door * T + 22 if door * T + 40 < W else door * T - 16
        if 1 <= xx <= W - 16: lz.pegar(barril(), xx, H_ED - 21)
    if extra == 'farol': farol_pared(lz, door * T + 21, ALERO + 9)
    lz.contorno()
    return lz

for k, cid in enumerate(PL['casas']):
    e = ED[cid]
    guardar(cid, casa10(e['w'], e['puerta'], 700 + k * 31, extra=['flores', 'barril', 'farol'][k % 3], piedra=PIEDRAS[(k * 2) % 3], jard=k % 2 == 1), casillas=e['w'], puerta=e['puerta'])

def letrero_d10(lz, x, y, w, h, texto, icono_fn=None, fondo=None, tinta=(46, 32, 24), centro=None):
    """Tabla con icono a la izquierda; devuelve la función que escribe el texto ya ampliado (x2)."""
    w = max(w, ancho_letrero(texto))
    if centro is not None: x = centro - w // 2
    x = max(2, min(lz.w - w - 2, x))
    if fondo is None: lz.pegar(tabla_letrero(w, h), x, y)
    else:
        lz.r(x, y, w, h, O); lz.r(x + 1, y + 1, w - 2, h - 2, fondo[1]); lz.r(x + 2, y + 2, w - 4, h - 4, fondo[2]); lz.hl(x + 2, y + 2, w - 4, fondo[3])
    if icono_fn: icono_fn(lz, x + 4, y + (h - 9) // 2)
    def escribir(im):
        d = ImageDraw.Draw(im); f = fuente(14)
        izq, der = (x + 16) * 2, (x + w - 3) * 2
        d.text(((izq + der) / 2, (y + h / 2) * 2 + 1), texto, font=f, fill=tinta, anchor='mm')
    return escribir

def ic_toro(lz, x, y):
    for j, fila in enumerate(['X.....X', 'XX...XX', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '.X.X.X.', '..XXX..', '..XXX..']):
        for i, ch in enumerate(fila):
            if ch == 'X': lz.p(x + 1 + i, y + j, (150, 100, 30))
def ic_huella(lz, x, y, c=(250, 250, 246)):
    lz.r(x + 3, y + 5, 5, 4, c); lz.r(x + 2, y + 6, 7, 2, c)
    for (i, j) in [(1, 2), (4, 0), (7, 0), (9, 2)]: lz.r(x + i, y + j, 2, 2, c)
def ic_casa(lz, x, y):
    lz.r(x + 1, y + 4, 8, 5, SILLAR[3]); linea(lz, x, y + 4, x + 5, y, CHAPA[3], 1); linea(lz, x + 5, y, x + 10, y + 4, CHAPA[3], 1); lz.r(x + 4, y + 6, 2, 3, MAD[2])
def ic_herradura(lz, x, y):
    for a in range(0, 181, 15):
        xx = x + 5 + round(4 * math.cos(math.radians(a + 180))); yy = y + 5 - round(4 * math.sin(math.radians(a)))
        lz.r(xx, yy, 2, 2, HIERRO[3])
    lz.r(x + 1, y + 5, 2, 4, HIERRO[3]); lz.r(x + 8, y + 5, 2, 4, HIERRO[3])
def ic_tren(lz, x, y): icono(lz, 'tren', x, y)

def acogida():
    e = ED['acogida']; W = e['w'] * T
    lz = base_casa(W, H_ED, 14, ALERO, 801)
    chimenea10(lz, W - 26, 8, 16)
    puerta_doble(lz, e['puerta'] * T + 1, H_ED - 36, 18, 31)
    ventana(lz, 0 * T + 9, ALERO + 16, 14, 14, True, False, False); ventana(lz, 5 * T - 3, ALERO + 16, 14, 14, True, False, False)
    farol_pared(lz, e['puerta'] * T + 21, ALERO + 14)
    esc = letrero_d10(lz, 0, ALERO + 1, 60, 13, 'Acogida', ic_casa, centro=W // 2)
    macizo(lz, 3, H_ED - 12, 18); macizo(lz, W - 22, H_ED - 12, 18)
    lz.contorno(); return lz, esc
lz, esc = acogida(); guardar('acogida', lz, esc, casillas=ED['acogida']['w'], puerta=ED['acogida']['puerta'])

def veterinario():
    e = ED['vet']; W = e['w'] * T
    lz = base_casa(W, H_ED, 14, ALERO, 811, ramp=[(70, 64, 60), (136, 128, 118), (184, 174, 158), (210, 200, 184), (226, 218, 202), (242, 236, 224)])
    px_ = e['puerta'] * T + 1
    puerta_doble(lz, px_, H_ED - 36, 18, 31)
    for c in (0, 4): ventana(lz, c * T + 6, ALERO + 16, 16, 15, True, False, False)
    esc = letrero_d10(lz, 0, ALERO + 1, 60, 13, 'Veterinario', ic_huella, fondo=VERDE_V, tinta=(250, 250, 244), centro=W // 2)
    lz.pegar(cajas(), 1, H_ED - 21); macizo(lz, W - 26, H_ED - 12, 20)
    lz.contorno(); return lz, esc
lz, esc = veterinario(); guardar('vet', lz, esc, casillas=ED['vet']['w'], puerta=ED['vet']['puerta'])

def piensos():
    """Almacén de piensos: frente de madera abierto con sacos de hoja, heno y farol dentro."""
    e = ED['piensos']; W = e['w'] * T
    lz = base_casa(W, H_ED, 14, ALERO, 821)
    x0, x1, y0 = 22, W - 20, ALERO + 18
    lz.r(x0 - 4, y0 - 4, x1 - x0 + 8, H_ED - y0, O)
    lz.r(x0 - 3, y0 - 3, x1 - x0 + 6, 4, MAD[3]); lz.hl(x0 - 3, y0 - 3, x1 - x0 + 6, MAD[5])
    for xx in (x0 - 3, x1 - 1): lz.r(xx, y0, 4, H_ED - y0 - 5, MAD[3]); lz.vl(xx, y0, H_ED - y0 - 5, MAD[4])
    for j in range(H_ED - y0 - 5):
        t = j / (H_ED - y0 - 5)
        lz.hl(x0 + 1, y0 + 1 + j, x1 - x0 - 2, (96, 64, 40) if t < 0.2 else (74, 50, 34) if t < 0.6 else (60, 40, 28))
    lz.luces.append(((x0 + x1) / 2, y0 + 10, 40))
    farol_pared(lz, (x0 + x1) // 2 - 8, y0 + 1)
    for k, xx in enumerate(range(x0 + 4, x1 - 14, 15)):                 # estantes con sacos y heno
        lz.pegar(saco(), xx, H_ED - 28) if k % 3 != 1 else lz.pegar(heno(16), xx, H_ED - 24)
    lz.hl(x0 + 1, y0 + 14, x1 - x0 - 2, MAD[2])
    for xx in range(x0 + 3, x1 - 8, 9): lz.r(xx, y0 + 7, 6, 7, (200, 190, 160) if xx % 2 else HENO[3]); lz.hl(xx, y0 + 7, 6, (236, 226, 200))
    esc = letrero_d10(lz, 0, ALERO + 1, 60, 13, 'Piensos', ic_toro, centro=W // 2)
    lz.pegar(barril(), 2, H_ED - 21); lz.pegar(saco(), W - 18, H_ED - 19)
    lz.contorno(); return lz, esc
lz, esc = piensos(); guardar('piensos', lz, esc, casillas=ED['piensos']['w'], puerta=ED['piensos']['puerta'])

def granero(e, H, puerta_tipo='establo', texto=None, icono_fn=None, sem=0):
    """Granero de tablas con hastial de frente, aleros de chapa azul y ventanuco del pajar encendido."""
    W = e['w'] * T; lz = L(W, H)
    alero = H - (e['h'] * T) + 6
    cx = W // 2
    # muro de tablas verticales
    for y in range(alero, H):
        for x in range(2, W - 2):
            k = x % 6
            lz.p(x, y, MAD[1] if k == 5 else MAD[4] if k == 0 else MAD[3] if (x // 6) % 2 else MAD[2])
    for xx in (2, W - 7): lz.r(xx, alero, 5, H - alero, MAD[2]); lz.vl(xx, alero, H - alero, MAD[4])
    lz.r(2, alero, W - 4, 4, MAD[2]); lz.hl(2, alero, W - 4, MAD[4])
    # hastial y aleros de chapa
    alto_h = alero - 4
    for j in range(alto_h):
        ww = int((W / 2 - 2) * (j + 1) / alto_h)
        for x in range(cx - ww, cx + ww):
            k = x % 6
            lz.p(x, 4 + j, MAD[1] if k == 5 else MAD[4] if k == 0 else MAD[3])
    for j in range(alto_h + 6):
        ww = int((W / 2) * (j + 1) / (alto_h + 4))
        for d in range(7):
            for s in (-1, 1):
                x = cx + s * (ww - d) - (1 if s > 0 else 0)
                if 0 <= x < W: lz.p(x, j, CHAPA[4] if d == 0 else CHAPA[3] if d < 3 else CHAPA[2] if d < 6 else CHAPA[0])
    lz.sombrear(2, alero, W - 4, 3, 0.7)
    # ventanuco del pajar
    wy = max(14, alto_h // 2 - 2)
    lz.r(cx - 8, wy - 1, 16, 14, O); lz.r(cx - 7, wy, 14, 12, LUZ[3]); lz.r(cx - 6, wy + 1, 5, 4, LUZ[4]); lz.vl(cx, wy, 12, MAD[1]); lz.hl(cx - 7, wy + 6, 14, MAD[1])
    lz.luces.append((cx, wy + 6, 26))
    px_ = e['puerta'] * T + 10
    if puerta_tipo == 'establo':                                       # portón doble con cruces
        dw, dh = 36, 42
        x0 = px_ - dw // 2
        lz.r(x0 - 2, H - dh - 3, dw + 4, dh + 3, O)
        for half in (0, 1):
            hx = x0 + half * (dw // 2)
            lz.r(hx, H - dh, dw // 2, dh - 1, MAD[3])
            for xx in range(hx, hx + dw // 2, 4): lz.vl(xx, H - dh, dh - 1, MAD[2])
            lz.r(hx, H - dh, dw // 2, 3, MAD[4]); lz.r(hx, H - 5, dw // 2, 3, MAD[4]); lz.vl(hx, H - dh, dh - 1, MAD[4]); lz.vl(hx + dw // 2 - 1, H - dh, dh - 1, MAD[1])
            linea(lz, hx + 1, H - dh + 2, hx + dw // 2 - 3, H - 5, MAD[4], 2); linea(lz, hx + dw // 2 - 3, H - dh + 2, hx + 1, H - 5, MAD[4], 2)
        lz.vl(px_, H - dh, dh, O)
    elif puerta_tipo == 'abierto':                                     # frente abierto con lana
        x0, x1 = 12, W - 12
        lz.r(x0, alero + 8, x1 - x0, H - alero - 9, (70, 48, 32))
        for j in range(H - alero - 9): lz.hl(x0, alero + 8 + j, x1 - x0, (92, 62, 40) if j < 6 else (70, 48, 32) if j < 30 else (58, 40, 28))
        for xx in (x0, x1 - 4, cx - 2): lz.r(xx, alero + 4, 4, H - alero - 5, MAD[3]); lz.vl(xx, alero + 4, H - alero - 5, MAD[4])
        linea(lz, x0 + 4, alero + 16, x0 + 14, alero + 6, MAD[3], 2); linea(lz, x1 - 4, alero + 16, x1 - 14, alero + 6, MAD[3], 2)
        lz.hl(x0, alero + 26, x1 - x0, MAD[2])
        for xx in range(x0 + 6, x1 - 16, 18):
            for (dx, dy, rr) in [(4, 0, 4), (9, 1, 4), (6, -3, 3.5)]: disco(lz, xx + dx, alero + 22 + dy, rr, LANA)
        lz.luces.append((cx, alero + 16, 34)); farol_pared(lz, cx - 8, alero + 10)
        for xx in (x0 + 4, x1 - 26):
            lz.r(xx, H - 16, 22, 14, MAD[2]); lz.hl(xx, H - 16, 22, MAD[4]); lz.hl(xx, H - 10, 22, MAD[1])
            for (dx, dy, rr) in [(5, -2, 5), (12, -3, 5.5), (18, -1, 4.5), (9, -7, 4.5), (15, -8, 4)]: disco(lz, xx + dx, H - 16 + dy, rr, LANA)
    else:                                                               # puerta doble de tablas
        puerta_doble(lz, e['puerta'] * T + 1, H - 36, 18, 31)
    esc = None
    if texto: esc = letrero_d10(lz, 0, alero + 6, 50, 13, texto, icono_fn, centro=cx)
    lz.contorno(); return lz, esc
lz, esc = granero(ED['establo'], 118, 'establo', 'Establo', ic_toro, 3); guardar('establo', lz, esc, casillas=8, puerta=ED['establo']['puerta'])
lz, esc = granero(ED['esquileo'], 104, 'abierto', None, None, 5); guardar('esquileo', lz, esc, casillas=8, puerta=ED['esquileo']['puerta'])
lz, esc = granero(ED['picadero'], 104, 'tablas', 'Picadero', ic_herradura, 7); guardar('picadero', lz, esc, casillas=6, puerta=ED['picadero']['puerta'])

def estacion():
    e = ED['estacion']; W = e['w'] * T
    lz = base_casa(W, H_ED, 14, ALERO, 991)
    puerta_doble(lz, e['puerta'] * T + 1, H_ED - 36, 18, 31)
    ventana(lz, 4 * T + 3, ALERO + 16, 16, 14, True, False, False)
    esc = letrero_d10(lz, 0, ALERO + 1, 60, 13, 'Distrito 10', ic_tren, centro=W // 2)
    for j in range(-5, 6):
        for i in range(-5, 6):
            d = math.hypot(i, j)
            if d <= 5: lz.p(W - 12 + i, ALERO + 22 + j, O if d > 4 else (240, 232, 210))
    lz.vl(W - 12, ALERO + 19, 3, O); lz.hl(W - 12, ALERO + 22, 3, O)
    lz.contorno(); return lz, esc
lz, esc = estacion(); guardar('estacion', lz, esc, casillas=ED['estacion']['w'], puerta=ED['estacion']['puerta'])

def puesto(k):
    """Puesto de la quesería (4 casillas): tejadillo de chapa azul, toldo a rayas azul y blanco con festón,
    jamones colgados, mostrador con quesos y botellas de leche. Hueco detrás para quien vende."""
    W, H = 4 * T, 78; lz = L(W, H)
    for x in (2, W - 6): lz.r(x, 16, 4, H - 16, MAD[3]); lz.vl(x, 16, H - 16, MAD[4]); lz.vl(x + 3, 16, H - 16, MAD[1])
    chapa(lz, 0, 0, W, 12, CHAPA, 40 + k, True)
    toldo_rayas(lz, 0, 12, W, 12, AZUL[2], (242, 240, 232))
    for x in range(0, W, 6):
        c = AZUL[2] if (x // 6) % 2 == 0 else (242, 240, 232)
        lz.r(x + 1, 25, 4, 2, osc2(c, 0.9)); lz.p(x + 2, 27, osc2(c, 0.8)); lz.p(x + 3, 27, osc2(c, 0.8))
    for xx in (12, 24, W - 22) if k == 0 else (14, W - 26, W - 16):      # jamones y quesos colgados
        lz.vl(xx + 3, 28, 3, MAD[1])
        if (xx // 6) % 2 == 0:
            for j in range(10):
                ww = 2 + j // 3
                lz.hl(xx + 3 - ww // 2, 31 + j, ww + 1, (196, 120, 90) if j < 7 else (230, 220, 200))
        else:
            disco(lz, xx + 3, 34, 3.4, [(150, 110, 30), (210, 170, 60), (236, 200, 90), (248, 224, 130), (255, 240, 170)])
    my = H - 30
    lz.r(2, my + 10, W - 4, H - my - 11, MAD[3]); lz.hl(2, my + 10, W - 4, MAD[5])
    for y in range(my + 14, H - 2, 4): lz.hl(2, y, W - 4, MAD[2])
    QUESO = [(150, 110, 30), (210, 170, 60), (236, 200, 90), (248, 224, 130), (255, 240, 170)]
    for i, xx in enumerate(range(5, W - 8, 11)):
        if (i + k) % 3 == 1:
            for b in range(3): lz.r(xx + b * 3, my + 1, 3, 9, (214, 230, 236)); lz.r(xx + b * 3, my + 5, 3, 5, (246, 248, 244)); lz.p(xx + b * 3 + 1, my, (90, 130, 170))
        else:
            lz.r(xx, my + 4, 10, 6, QUESO[2]); lz.hl(xx, my + 4, 10, QUESO[4]); lz.hl(xx, my + 9, 10, QUESO[0])
            lz.r(xx + 2, my + 1, 6, 3, QUESO[3]); lz.hl(xx + 2, my + 1, 6, QUESO[4])
    lz.hl(0, H - 1, W, O)
    lz.contorno(); return lz
for k in range(2): guardar(f'puesto{k}', puesto(k))

def ayuntamiento():
    """Ayuntamiento del 10: sillar claro, tejado de chapa verde con buhardillas, frontón con el toro,
    cúpula con columnas, banderas rojas, estandartes azules, columnas, doble puerta en arco y escalinata."""
    e = ED['ayto']; W = e['w'] * T; H = 160
    lz = L(W, H); cx = W // 2
    tejado_y, al = 44, 96
    # fachada
    sillar(lz, 1, al - 6, W - 2, H - al + 6, SILLAR, 961, 6, 12)
    lz.vl(0, al - 6, H - al + 6, O); lz.vl(W - 1, al - 6, H - al + 6, O)
    # tejado verde
    chapa(lz, 4, tejado_y, W - 8, al - tejado_y - 4, VERDE_T, 962, False)
    lz.r(0, al - 8, W, 5, SILLAR[4]); lz.hl(0, al - 8, W, SILLAR[5]); lz.hl(0, al - 4, W, SILLAR[1]); lz.hl(0, al - 9, W, O); lz.hl(0, al - 3, W, O)
    lz.sombrear(1, al - 3, W - 2, 4, 0.66)
    # buhardillas
    for bx in (28, W - 46):
        lz.r(bx, 56, 18, 18, O); lz.r(bx + 1, 60, 16, 14, SILLAR[4])
        for j in range(8):
            for i in range(-j - 2, j + 3): lz.p(bx + 9 + i, 52 + j, VERDE_T[3] if i < 0 else VERDE_T[2])
        lz.r(bx + 4, 62, 10, 10, O); lz.r(bx + 5, 63, 8, 8, LUZ[3]); lz.r(bx + 5, 63, 3, 3, LUZ[4]); lz.vl(bx + 9, 63, 8, MAD[1])
        lz.luces.append((bx + 9, 67, 16))
    # cúpula con columnas
    lz.r(cx - 20, 26, 40, 22, O); lz.r(cx - 19, 27, 38, 20, SILLAR[4])
    for xx in range(cx - 16, cx + 16, 8): lz.r(xx, 30, 4, 16, SILLAR[5]); lz.vl(xx + 3, 30, 16, SILLAR[2]); lz.r(xx + 4, 31, 4, 15, (60, 70, 74))
    lz.r(cx - 21, 44, 42, 4, SILLAR[3]); lz.hl(cx - 21, 44, 42, SILLAR[5])
    for j in range(14):
        ww = int(22 - (j * j) / 10)
        for i in range(-ww, ww): lz.p(cx + i, 25 - j, VERDE_T[4] if i < -ww // 2 else VERDE_T[3] if i < ww // 3 else VERDE_T[2])
    lz.r(cx - 2, 5, 4, 6, ORO[2]); disco(lz, cx, 4, 2.6, [ORO[0], ORO[1], ORO[2], ORO[3], (255, 246, 190)])
    # banderas rojas en mástil dorado
    for (fx, s) in ((34, 1), (W - 36, 1)):
        lz.r(fx, 8, 2, 50, ORO[1]); lz.vl(fx, 8, 50, ORO[3]); lz.r(fx - 1, 56, 4, 3, ORO[1])
        for j in range(12):
            ww = 16 - abs(j - 6) // 2 - (j // 4)
            lz.hl(fx + 2, 9 + j, ww, ROJO[2] if j < 8 else ROJO[1])
        lz.hl(fx + 2, 9, 14, ROJO[3])
    # frontón con el toro
    fy = al - 6
    for j in range(30):
        ww = 54 - int(j * 1.8)
        if ww <= 2: break
        for x in range(cx - ww, cx + ww): lz.p(x, fy - j, SILLAR[3] if (x + j) % 13 else SILLAR[2])
        lz.p(cx - ww - 1, fy - j, SILLAR[5]); lz.p(cx - ww - 2, fy - j, O); lz.p(cx + ww, fy - j, SILLAR[1]); lz.p(cx + ww + 1, fy - j, O)
    lz.r(cx - 14, fy - 22, 28, 18, (70, 60, 56)); lz.r(cx - 13, fy - 21, 26, 16, (96, 84, 76))
    toro(lz, cx - 11, fy - 20, ORO[2], (96, 84, 76), 2) if False else toro(lz, cx - 5, fy - 18, ORO[2], (96, 84, 76), 1)
    lz.r(cx - 56, fy, 112, 4, SILLAR[4]); lz.hl(cx - 56, fy, 112, SILLAR[5]); lz.hl(cx - 56, fy + 4, 112, O)
    # columnas a los lados de la puerta
    px_ = e['puerta'] * T + 2
    for xx in (px_ - 16, px_ + 40):
        lz.r(xx - 1, al - 2, 10, H - al - 6, O); lz.r(xx, al - 2, 8, H - al - 6, SILLAR[4]); lz.vl(xx, al - 2, H - al - 6, SILLAR[5]); lz.vl(xx + 6, al - 2, H - al - 6, SILLAR[2])
        lz.r(xx - 2, al - 3, 12, 3, SILLAR[5]); lz.r(xx - 2, H - 10, 12, 3, SILLAR[3])
    # doble puerta en arco con cristales
    dx0, dw, dh = px_, 36, 42
    puerta(lz, dx0, H - dh - 8, dw, dh, True, MAD)
    lz.vl(dx0 + dw // 2, H - dh, dh - 8, O)
    for (gx, gy) in [(dx0 + 4, H - dh + 2), (dx0 + 22, H - dh + 2)]:
        lz.r(gx, gy, 10, 8, O); lz.r(gx + 1, gy + 1, 8, 6, LUZ[3]); lz.vl(gx + 5, gy + 1, 6, MAD[1]); lz.hl(gx + 1, gy + 4, 8, MAD[1])
    lz.luces.append((dx0 + 18, H - dh + 6, 22))
    # estandartes azules y faroles
    for xx in (16, W - 34):
        b = estandarte(46, False); lz.pegar(b, xx, al + 2)
    for xx in (px_ - 30, px_ + 52): farol_pared(lz, xx, al + 14)
    # jardineras y escalinata
    for xx in (4, 44, W - 64, W - 24):
        lz.r(xx, H - 22, 20, 9, MAD[3]); lz.hl(xx, H - 22, 20, MAD[5]); lz.hl(xx, H - 14, 20, MAD[1]); macizo(lz, xx, H - 30, 20)
    for k in range(4):
        ww = 50 + k * 8; yy = H - 9 + k * 2
        lz.r(px_ + 18 - ww // 2, yy, ww, 2, SILLAR[4] if k % 2 == 0 else SILLAR[3]); lz.hl(px_ + 18 - ww // 2, yy, ww, SILLAR[5] if k % 2 == 0 else SILLAR[2])
    lz.contorno(); return lz
guardar('ayto', ayuntamiento(), casillas=ED['ayto']['w'])

def puerta_muralla():
    """Puerta de la muralla (6 x 2 casillas): dos torres almenadas con estandarte rojo y farol, y el arco
    de dovelas por el que se pasa (hueco transparente)."""
    W, H = 6 * T, 100; lz = L(W, H)
    ox0, ox1, oy_ = 44, 76, 56
    # lienzo de muralla entre las torres, con el arco
    sillar(lz, 36, 38, 48, H - 38, SILLAR, 971, 6, 11)
    for x in range(36, 84, 8): lz.r(x, 30, 5, 8, SILLAR[4]); lz.hl(x, 30, 5, SILLAR[5]); lz.vl(x + 4, 30, 8, SILLAR[2])
    lz.r(36, 37, 48, 2, SILLAR[1])
    r = (ox1 - ox0) / 2; acx = (ox0 + ox1) / 2 - 0.5
    for yy in range(oy_ - 22, H):
        for xx in range(ox0 - 6, ox1 + 6):
            d = math.hypot(xx - acx, yy - oy_)
            hueco = (ox0 <= xx < ox1 and yy >= oy_) or (yy < oy_ and d <= r)
            if hueco: lz.a[yy, xx] = 0; continue
            if yy < oy_ and r < d <= r + 6:
                a = math.atan2(oy_ - yy, xx - acx) / math.pi * 9
                lz.p(xx, yy, O if (abs(a - round(a)) < 0.12 or d > r + 5) else SILLAR[5] if d < r + 2 else SILLAR[4])
    lz.r(ox0 - 2, oy_, 2, H - oy_, O); lz.r(ox1, oy_, 2, H - oy_, O)
    lz.r(int(acx) - 3, int(oy_ - r - 6), 7, 7, SILLAR[5]); lz.hl(int(acx) - 3, int(oy_ - r) , 7, SILLAR[2])
    # torres
    for tx in (0, 80):
        sillar(lz, tx + 1, 22, 38, H - 22, SILLAR, 972 + tx, 7, 13)
        lz.vl(tx, 22, H - 22, O); lz.vl(tx + 39, 22, H - 22, O)
        lz.sombrear(tx + (33 if tx == 0 else 1), 22, 6, H - 22, 0.78)
        for x in range(tx, tx + 40, 10):
            lz.r(x, 10, 7, 12, O); lz.r(x + 1, 11, 5, 11, SILLAR[4]); lz.hl(x + 1, 11, 5, SILLAR[5]); lz.vl(x + 5, 11, 11, SILLAR[2])
        lz.r(tx, 20, 40, 4, SILLAR[5]); lz.hl(tx, 23, 40, O)
        # estandarte rojo con el toro
        bx, by, bw, bh = tx + 9, 32, 22, 38
        lz.r(bx - 2, by - 2, bw + 4, 3, ORO[1]); lz.hl(bx - 2, by - 2, bw + 4, ORO[3])
        for y in range(by, by + bh):
            for x in range(bx, bx + bw):
                if y > by + bh - 9 and abs(x - (bx + bw / 2 - 0.5)) < (y - (by + bh - 9)) * 1.3: continue
                c = ROJO[2]
                if x in (bx, bx + bw - 1): c = ORO[2]
                elif x == bx + 1: c = ROJO[3]
                elif x == bx + bw - 2: c = ROJO[1]
                lz.p(x, y, c)
        toro(lz, bx + 5, by + 8, ORO[2], ROJO[1])
        farol_pared(lz, tx + (26 if tx == 0 else 2), 76)
    lz.contorno(); return lz
guardar('puerta_muralla', puerta_muralla())

def muralla():
    """Tramo de muralla almenada (1 casilla): almenas, adarve y cara de sillar."""
    lz = L(T, 36)
    sillar(lz, 0, 10, T, 26, SILLAR, 975, 6, 11)
    lz.r(0, 8, T, 3, SILLAR[5]); lz.hl(0, 11, T, SILLAR[1])
    for x in (0, 10):
        lz.r(x + 1, 0, 7, 9, SILLAR[4]); lz.hl(x + 1, 0, 7, SILLAR[5]); lz.vl(x + 7, 0, 9, SILLAR[2]); lz.vl(x, 0, 9, O); lz.vl(x + 8, 0, 9, O); lz.hl(x, 0, 9, O)
    lz.hl(0, 35, T, O)
    return lz
guardar('muralla', muralla())
print('edificios', len(man))

#### INTERIORES

# =================================================================================================
# INTERIORES (filas 2 y 3): revoque crema con vigas y tornapuntas, sillar con pilastras (Ayuntamiento),
# tablas de granero; suelos de tablas, losas y paja; muebles de la lámina
# =================================================================================================
CREMA = [(128, 110, 88), (180, 160, 128), (214, 196, 160), (228, 212, 178), (238, 226, 196), (248, 240, 218)]
def pared10(tipo, sem):
    W, H = 60, 60; lz = L(W, H, envolver=True); r = np.random.default_rng(sem)
    if tipo == 'vigas':
        lz.r(0, 0, W, H, CREMA[3])
        for _ in range(260): lz.r(int(r.integers(W)), int(r.integers(H)), int(r.integers(1, 3)), 1, CREMA[2] if r.random() < 0.7 else CREMA[4])
        lz.r(0, 4, W, 6, MAD[2]); lz.hl(0, 4, W, MAD[4]); lz.hl(0, 9, W, MAD[0])            # viga
        lz.r(28, 10, 5, H, MAD[2]); lz.vl(28, 10, H, MAD[4]); lz.vl(32, 10, H, MAD[1])        # poste
        for k in range(10): lz.r(18 + k, 20 - k, 3, 3, MAD[2]); lz.r(39 - k, 20 - k, 3, 3, MAD[2])   # tornapuntas
        tablas(lz, 0, H - 13, W, 12, MAD); lz.hl(0, H - 14, W, MAD[5]); lz.hl(0, H - 1, W, O)
    elif tipo == 'sillar':
        sillar(lz, 0, 0, W, H, SILLAR, sem, 7, 15)
        for xx in (0, 30):                                                                    # pilastras
            lz.r(xx, 0, 8, H, SILLAR[4]); lz.vl(xx, 0, H, SILLAR[5]); lz.vl(xx + 7, 0, H, SILLAR[1])
            lz.r(xx - 1, 8, 10, 3, SILLAR[5]); lz.hl(xx - 1, 11, 10, SILLAR[1])
        lz.r(0, 0, W, 6, SILLAR[3]); lz.hl(0, 5, W, SILLAR[1]); lz.hl(0, 0, W, SILLAR[5])
        lz.r(0, H - 8, W, 7, SILLAR[2]); lz.hl(0, H - 8, W, SILLAR[4]); lz.hl(0, H - 1, W, O)
    else:   # tablas del granero
        for x in range(W):
            k = x % 7
            for y in range(H): lz.p(x, y, MAD[1] if k == 6 else MAD[4] if k == 0 else MAD[3] if (x // 7) % 2 else MAD[2])
        for _ in range(8): lz.p(int(r.integers(W)), int(r.integers(14, H - 6)), MAD[0])
        lz.r(0, 6, W, 5, MAD[1]); lz.hl(0, 6, W, MAD[3])
        linea(lz, 4, 50, 26, 12, MAD[1], 3); linea(lz, 56, 50, 34, 12, MAD[1], 3)
        lz.r(28, 0, 5, H, MAD[1]); lz.vl(28, 0, H, MAD[3])
    lz.sombrear(0, 0, W, 4, 0.75)
    return lz
for t in ('vigas', 'sillar', 'tablas'): guardar(f'in_pared_{t}', pared10(t, 31 + len(t)), textura=True)

def lado10(tipo):
    lz = L(8, 20)
    c = MAD if tipo != 'sillar' else SILLAR
    lz.r(0, 0, 8, 20, c[2]); lz.vl(0, 0, 20, O); lz.vl(7, 0, 20, O); lz.vl(1, 0, 20, c[4]); lz.vl(6, 0, 20, c[1])
    for y in (0, 10): lz.hl(1, y, 6, c[1])
    return lz
for t in ('vigas', 'sillar', 'tablas'): guardar(f'in_lado_{t}', lado10(t), textura=True)

def suelo10(tipo, lado=64):
    lz = L(lado, lado, envolver=True); r = np.random.default_rng(len(tipo) * 17)
    if tipo == 'tablas':
        for n, y in enumerate(range(0, lado, 6)):
            x = -(n * 23) % 32
            while x < lado + 32:
                ww = int(r.integers(20, 34)); b = int(r.integers(2, 5))
                lz.r(x, y, ww, 6, MAD[b]); lz.hl(x, y, ww, MAD[min(5, b + 1)]); lz.hl(x, y + 5, ww, MAD[1]); lz.vl(x, y, 6, MAD[1])
                lz.p(x + 2, y + 2, MAD[1]); lz.p(x + ww - 3, y + 2, MAD[1])
                x += ww
    elif tipo == 'losas':
        for n, y in enumerate(range(0, lado, 8)):
            x = -(n % 2) * 8
            while x < lado + 16:
                b = int(r.choice([2, 3, 3, 4]))
                lz.r(x, y, 16, 8, LOSA[b]); lz.hl(x, y, 16, LOSA[min(5, b + 1)]); lz.hl(x, y + 7, 16, LOSA[1]); lz.vl(x, y, 8, LOSA[1])
                if r.random() < 0.3: lz.p(x + 5, y + 4, LOSA[b - 1])
                x += 16
    else:   # paja sobre tierra
        lz.r(0, 0, lado, lado, ARENA[2])
        for _ in range(900): lz.p(int(r.integers(lado)), int(r.integers(lado)), ARENA[int(r.integers(1, 4))])
        if tipo == 'paja':
            for _ in range(220):
                x, y = int(r.integers(lado)), int(r.integers(lado)); l = int(r.integers(3, 7)); d = int(r.choice([-1, 1]))
                for k in range(l): lz.p(x + k, y + (k * d) // 3, HENO[int(r.integers(2, 5))])
    return lz
for t in ('tablas', 'losas', 'paja', 'arena'): guardar(f'in_suelo_{t}', suelo10(t), textura=True)

def ventana10(arco=False):
    lz = L(30, 30 if arco else 26)
    if not arco:
        lz.r(4, 1, 22, 21, O); lz.r(5, 2, 20, 19, MAD[3]); lz.hl(5, 2, 20, MAD[5])
        for (px_, py_) in [(6, 3), (16, 3), (6, 12), (16, 12)]:
            for j in range(8):
                c = (150, 200, 230) if j < 3 else (176, 214, 236) if j < 5 else (110, 166, 90)
                lz.hl(px_, py_ + j, 8, c)
            lz.p(px_ + 1, py_ + 1, (246, 250, 252))
        lz.r(2, 21, 26, 3, CREMA[4]); lz.hl(2, 23, 26, O)
        for (x, c) in ((6, (220, 90, 130)), (20, (240, 200, 90))):
            disco(lz, x + 2, 19, 2.6, HOJA); lz.p(x + 2, 18, c)
    else:
        cx = 15
        for y in range(0, 30):
            for x in range(3, 27):
                d = math.hypot(x - cx + 0.5, y - 12)
                if y < 12 and d > 12: continue
                fr = (y < 12 and d > 10.5) or x in (3, 4, 25, 26) or y >= 28
                c = O if (fr and (x in (3, 26) or y == 29 or d > 11.5)) else SILLAR[4] if fr else (LUZ[3] if y < 14 else LUZ[2])
                lz.p(x, y, c)
        lz.vl(cx, 2, 26, MAD[2]); lz.hl(5, 16, 20, MAD[2])
        lz.luces.append((cx, 14, 26))
    return lz
guardar('in_ventana', ventana10()); guardar('in_ventana_arco', ventana10(True))

def cama_azul():
    lz = L(22, 42)
    lz.r(1, 0, 20, 8, MAD[2]); lz.hl(1, 0, 20, MAD[4]); lz.r(1, 0, 3, 41, MAD[2]); lz.r(18, 0, 3, 41, MAD[1])
    lz.r(4, 4, 14, 8, (246, 244, 236)); lz.hl(4, 4, 14, (255, 255, 252)); lz.hl(4, 11, 14, (200, 198, 190))
    for y in range(12, 38):
        for x in range(3, 19): lz.p(x, y, AZUL[3] if y < 14 else AZUL[2] if (x + y) % 9 else AZUL[1])
    lz.hl(3, 12, 16, (246, 244, 236)); lz.hl(3, 13, 16, (220, 218, 210))
    lz.r(1, 36, 20, 5, MAD[3]); lz.hl(1, 36, 20, MAD[5])
    lz.contorno(); return lz
guardar('in_cama_azul', cama_azul())

def in_estandarte(): return estandarte(34, False)
guardar('in_estandarte', in_estandarte())

def estanteria10(contenido='libros', ancho=20, alto=36):
    lz = L(ancho, alto)
    lz.r(0, 0, ancho, alto, MAD[1]); lz.r(1, 1, ancho - 2, alto - 2, MAD[2]); lz.vl(1, 1, alto - 2, MAD[4])
    r = np.random.default_rng(ancho + alto + len(contenido))
    for y in range(4, alto - 4, 10):
        lz.r(2, y, ancho - 4, 8, (60, 40, 28)); lz.hl(1, y + 8, ancho - 2, MAD[4])
        x = 3
        while x < ancho - 4:
            if contenido == 'libros':
                c = [(150, 50, 50), (60, 90, 140), (90, 130, 70), (200, 160, 70), (120, 70, 110)][int(r.integers(5))]
                hh = int(r.integers(5, 8)); lz.r(x, y + 8 - hh, 2, hh, c); lz.p(x, y + 8 - hh, osc2(c, 1.3)); x += 2
            elif contenido == 'tarros':
                lz.r(x, y + 2, 4, 6, (200, 214, 214)); lz.r(x + 1, y + 4, 2, 3, [HENO[3], (110, 160, 90), (200, 120, 60)][x % 3]); lz.hl(x, y + 1, 4, MAD[3]); x += 5
            elif contenido == 'botellas':
                c = [(120, 170, 200), (170, 200, 230), (90, 140, 110)][x % 3]
                lz.r(x, y + 3, 3, 5, c); lz.p(x + 1, y + 2, c); lz.p(x + 1, y + 1, (240, 240, 240)); x += 4
            else:   # documentos y legajos
                if r.random() < 0.5: lz.r(x, y + 3, 5, 5, (236, 226, 196)); lz.hl(x, y + 5, 5, (200, 60, 50)); x += 6
                else: lz.r(x, y + 1, 2, 7, (226, 214, 180)); lz.p(x, y + 1, (180, 150, 110)); x += 3
    lz.contorno(); return lz
guardar('in_estanteria', estanteria10()); guardar('in_estante_tarros', estanteria10('tarros', 40, 38))
guardar('in_archivo', estanteria10('legajos', 22, 38)); guardar('in_estante_med', estanteria10('botellas', 24, 22))

def alfombra(ancho, alto, fondo, borde, toro_=True):
    lz = L(ancho, alto)
    lz.r(0, 0, ancho, alto, borde[1]); lz.r(2, 2, ancho - 4, alto - 4, fondo[2]); lz.r(4, 4, ancho - 8, alto - 8, fondo[1]); lz.r(5, 5, ancho - 10, alto - 10, fondo[2])
    for x in range(3, ancho - 3, 3): lz.p(x, 1, borde[2]); lz.p(x, alto - 2, borde[2])
    if toro_: toro(lz, ancho // 2 - 5, alto // 2 - 5, borde[2], fondo[1])
    return lz
guardar('in_alfombra_toro', alfombra(60, 34, [(70, 70, 96), (90, 92, 124), (110, 114, 150)], ORO))
guardar('in_alfombra_azul', alfombra(30, 60, AZUL, ORO, False))

def planta10(alto=26):
    lz = L(18, alto); r = np.random.default_rng(alto)
    lz.r(4, alto - 9, 10, 8, (170, 92, 60)); lz.hl(4, alto - 9, 10, (206, 128, 84)); lz.hl(5, alto - 2, 8, (120, 64, 40))
    for _ in range(9): disco(lz, r.uniform(4, 14), r.uniform(4, alto - 11), r.uniform(2.6, 4.2), HOJA)
    lz.contorno(); return lz
guardar('in_planta', planta10())

def mesita(carga='tetera', ancho=24):
    lz = L(ancho, 22)
    lz.r(1, 8, ancho - 2, 4, MAD[3]); lz.hl(1, 8, ancho - 2, MAD[5]); lz.hl(1, 11, ancho - 2, MAD[1])
    for x in (2, ancho - 4): lz.r(x, 12, 2, 9, MAD[2])
    lz.r(3, 15, ancho - 6, 2, MAD[2])
    if carga == 'tetera':
        lz.r(5, 3, 7, 5, (236, 236, 232)); lz.p(12, 4, (236, 236, 232)); lz.r(7, 2, 3, 1, (200, 200, 196)); lz.r(14, 4, 4, 4, (220, 220, 216)); lz.p(18, 5, (200, 200, 196))
    elif carga == 'queso':
        lz.r(4, 4, 9, 4, HENO[3]); lz.hl(4, 4, 9, HENO[4]); lz.r(14, 3, 3, 5, (214, 230, 236)); lz.r(14, 5, 3, 3, (250, 250, 246))
    elif carga == 'botellas':
        for k, c in enumerate([(120, 170, 200), (200, 220, 230), (90, 140, 110)]): lz.r(4 + k * 5, 2, 3, 6, c); lz.p(5 + k * 5, 1, (240, 240, 240))
    lz.contorno(); return lz
guardar('in_mesita', mesita()); guardar('in_mesa_queso', mesita('queso', 40)); guardar('in_mesa_vet', mesita('botellas'))

def comoda():
    lz = L(22, 24)
    lz.r(1, 2, 20, 21, MAD[3]); lz.hl(1, 2, 20, MAD[5])
    for y in (6, 13): lz.r(3, y, 16, 6, MAD[2]); lz.hl(3, y, 16, MAD[4]); lz.r(10, y + 2, 2, 2, ORO[2])
    lz.contorno(); return lz
guardar('in_comoda', comoda())

def arcon():
    lz = L(22, 16)
    lz.r(1, 3, 20, 12, MAD[3]); lz.r(1, 3, 20, 4, MAD[4]); lz.hl(1, 3, 20, MAD[5]); lz.hl(1, 7, 20, MAD[1])
    for x in (4, 16): lz.vl(x, 3, 12, HIERRO[2])
    lz.r(10, 7, 3, 3, ORO[2])
    lz.contorno(); return lz
guardar('in_arcon', arcon())

def lampara():
    lz = L(20, 22)
    lz.vl(10, 0, 8, HIERRO[1]); lz.hl(4, 8, 13, HIERRO[2])
    for x in (4, 10, 16):
        lz.r(x - 2, 9, 5, 6, O); lz.r(x - 1, 10, 3, 4, LUZ[3]); lz.p(x - 1, 10, LUZ[4])
    lz.luces.append((10, 12, 34))
    return lz
guardar('in_lampara', lampara())

def farol_in():
    lz = L(14, 14); farol_pared(lz, 0, 1); return lz
guardar('in_farol', farol_in())

def mostrador(ancho=80, bascula=True):
    lz = L(ancho, 30)
    lz.r(0, 8, ancho, 22, O); lz.r(1, 9, ancho - 2, 20, MAD[3]); lz.r(1, 9, ancho - 2, 4, MAD[4]); lz.hl(1, 9, ancho - 2, MAD[5])
    for x in range(6, ancho - 4, 16): lz.r(x, 15, 12, 11, MAD[2]); lz.hl(x, 15, 12, MAD[1]); lz.vl(x + 11, 15, 11, MAD[4])
    if bascula:
        bx = ancho - 26
        lz.r(bx, 4, 14, 5, (220, 222, 226)); lz.hl(bx, 4, 14, (250, 250, 252)); lz.r(bx + 5, 0, 4, 4, (180, 184, 190)); lz.r(bx + 2, 0, 10, 2, (200, 204, 210))
    lz.pegar(saco(), 4, -2) if False else None
    return lz
guardar('in_mostrador', mostrador())

def sacos2():
    lz = L(36, 26)
    lz.pegar(saco(), 2, 6); lz.pegar(saco(), 18, 6); lz.pegar(saco(), 10, 0)
    return lz
guardar('in_sacos', sacos2())

def caja_heno():
    lz = L(22, 22)
    lz.r(1, 8, 20, 13, MAD[3]); lz.hl(1, 8, 20, MAD[5]); lz.hl(1, 20, 20, MAD[1]); linea(lz, 2, 9, 19, 19, MAD[2], 1)
    r = np.random.default_rng(5)
    for _ in range(70):
        x, y = int(r.uniform(2, 20)), int(r.uniform(1, 10)); lz.p(x, y, HENO[int(r.integers(1, 5))])
    lz.contorno(); return lz
guardar('in_caja_heno', caja_heno())
guardar('in_cajas', cajas()); guardar('in_heno', heno(40)); guardar('in_barril', barril())

def escritorio():
    lz = L(60, 30)
    lz.r(0, 8, 60, 22, O); lz.r(1, 9, 58, 20, MAD[2]); lz.r(1, 9, 58, 4, MAD[4]); lz.hl(1, 9, 58, MAD[5])
    for x in (4, 40): lz.r(x, 15, 16, 12, MAD[3]); lz.hl(x, 15, 16, MAD[1]); lz.r(x + 7, 20, 2, 2, ORO[2])
    lz.r(8, 2, 12, 7, (140, 50, 50)); lz.r(9, 1, 10, 2, (236, 226, 200)); lz.r(24, 4, 12, 5, (246, 240, 224)); lz.hl(25, 6, 10, (150, 140, 130))
    lz.r(42, 3, 10, 6, AZUL[2]); lz.hl(42, 3, 10, AZUL[3])
    return lz
guardar('in_escritorio', escritorio())

def farola_in():
    lz = L(14, 44)
    lz.r(2, 34, 10, 9, SILLAR[3]); lz.hl(2, 34, 10, SILLAR[5]); lz.hl(2, 42, 10, O)
    lz.r(6, 12, 3, 22, ORO[1]); lz.vl(6, 12, 22, ORO[3])
    lz.r(2, 2, 10, 11, O); lz.r(3, 3, 8, 8, LUZ[3]); lz.r(4, 4, 3, 3, LUZ[4]); lz.r(1, 0, 12, 3, ORO[1])
    lz.luces.append((7, 7, 30)); lz.contorno(); return lz
guardar('in_farola', farola_in())

def maceta_flores():
    lz = L(20, 30); r = np.random.default_rng(8)
    lz.r(4, 20, 12, 9, SILLAR[3]); lz.hl(4, 20, 12, SILLAR[5]); lz.hl(4, 28, 12, O)
    lz.r(3, 13, 14, 8, ORO[1]); lz.hl(3, 13, 14, ORO[3]); lz.hl(3, 20, 14, ORO[0])
    for _ in range(10): disco(lz, r.uniform(4, 16), r.uniform(5, 12), r.uniform(2.5, 4), HOJA)
    for _ in range(16):
        x, y = int(r.uniform(3, 17)), int(r.uniform(2, 12))
        if lz.a[y, x, 3]: lz.p(x, y, FLOR[int(r.integers(0, 4))])
    lz.contorno(); return lz
guardar('in_maceta_flores', maceta_flores())

def armario_med():
    lz = L(24, 40)
    lz.r(1, 0, 22, 39, BLANCO[3]); lz.vl(1, 0, 39, BLANCO[4]); lz.vl(22, 0, 39, BLANCO[1])
    lz.r(3, 3, 18, 16, (170, 200, 210))
    for y in (6, 12):
        lz.hl(3, y + 5, 18, BLANCO[2])
        for x in range(4, 20, 4): lz.r(x, y, 3, 5, [(120, 170, 200), (250, 250, 250), (200, 120, 120)][x % 3])
    lz.r(3, 21, 18, 16, BLANCO[2]); lz.vl(12, 21, 16, BLANCO[1]); lz.r(10, 28, 1, 3, HIERRO[2]); lz.r(14, 28, 1, 3, HIERRO[2])
    lz.contorno(); return lz
guardar('in_armario', armario_med())

def mesa_vaca():
    """Camilla del veterinario con una vaca encima (lámina, fila 3)."""
    lz = L(60, 46)
    lz.r(4, 30, 52, 4, BLANCO[3]); lz.hl(4, 30, 52, BLANCO[4]); lz.hl(4, 33, 52, BLANCO[1])
    for x in (7, 50): lz.r(x, 34, 3, 11, HIERRO[3]); lz.r(x - 2, 44, 7, 2, HIERRO[2])
    lz.r(9, 39, 42, 2, HIERRO[3])
    v = vaca(6); lz.pegar(v, 12, 4)
    lz.contorno(); return lz
guardar('in_mesa_vaca', mesa_vaca())

def cartel_huella():
    lz = L(26, 22)
    lz.r(0, 0, 26, 22, O); lz.r(1, 1, 24, 20, VERDE_V[1]); lz.r(2, 2, 22, 18, VERDE_V[2]); lz.hl(2, 2, 22, VERDE_V[3])
    ic_huella(lz, 8, 6)
    return lz
guardar('in_cartel_huella', cartel_huella())

def cuerdas():
    lz = L(40, 24)
    lz.r(0, 2, 40, 3, MAD[2]); lz.hl(0, 2, 40, MAD[4])
    for cx in (8, 20, 32):
        lz.r(cx - 1, 4, 2, 3, HIERRO[2])
        for a in range(0, 360, 12):
            for rr in (5, 6):
                x = cx + round(rr * 0.8 * math.cos(math.radians(a))); y = 13 + round(rr * math.sin(math.radians(a)))
                lz.p(x, y, HENO[2] if rr == 5 else HENO[1])
    return lz
guardar('in_cuerdas', cuerdas())

def herraduras():
    lz = L(36, 16)
    lz.r(0, 1, 36, 3, MAD[2]); lz.hl(0, 1, 36, MAD[4])
    for x in (3, 14, 25): ic_herradura(lz, x, 4)
    return lz
guardar('in_herraduras', herraduras())

def pesebre():
    """Pesebre largo con heno y una vaca comiendo detrás (establo, fila 4 de la lámina)."""
    lz = L(60, 44)
    lz.pegar(vaca(7, comiendo=True), 4, 0); lz.pegar(espejo(vaca(8, comiendo=True)), 22, 2)
    lz.r(0, 26, 60, 16, O); lz.r(1, 27, 58, 14, MAD[3]); lz.hl(1, 27, 58, MAD[5]); lz.hl(1, 33, 58, MAD[1])
    for x in (2, 56): lz.r(x, 41, 2, 3, MAD[1])
    r = np.random.default_rng(9)
    for _ in range(160):
        x, y = int(r.uniform(2, 58)), int(r.uniform(19, 29)); lz.p(x, y, HENO[int(r.integers(1, 5))])
    lz.contorno(); return lz
guardar('in_pesebre', pesebre())

def separador():
    lz = L(8, 40)
    lz.r(2, 0, 4, 40, MAD[3]); lz.vl(2, 0, 40, MAD[4]); lz.vl(5, 0, 40, MAD[1])
    for y in (10, 22): lz.r(0, y, 8, 3, MAD[2]); lz.hl(0, y, 8, MAD[4])
    lz.contorno(); return lz
guardar('in_separador', separador())

def cubo():
    lz = L(16, 16)
    for y in range(4, 15):
        ww = 5 + (14 - y) // 4
        lz.hl(8 - ww, y, ww * 2, MAD[3] if y % 4 else HIERRO[2])
    lz.r(3, 3, 10, 2, (240, 240, 236)); lz.hl(4, 4, 8, (250, 250, 248))
    lz.contorno(); return lz
guardar('in_cubo', cubo())

def horca():
    lz = L(12, 40)
    linea(lz, 6, 38, 6, 8, MAD[3], 2); lz.r(2, 6, 9, 2, HIERRO[3])
    for x in (2, 5, 8, 10): lz.vl(x, 0, 6, HIERRO[3])
    lz.contorno(); return lz
guardar('in_horca', horca())

def lana_monton():
    lz = L(30, 22); r = np.random.default_rng(12)
    for (dx, dy, rr) in [(7, 14, 6), (15, 15, 6.5), (23, 14, 5.5), (11, 8, 5.5), (19, 8, 5), (15, 4, 4)]: disco(lz, dx, dy, rr, LANA)
    lz.contorno(); return lz
guardar('in_lana', lana_monton())

def mesa_esquileo():
    lz = L(40, 30)
    lz.r(1, 14, 38, 4, MAD[3]); lz.hl(1, 14, 38, MAD[5]); lz.hl(1, 17, 38, MAD[1])
    for x in (3, 34): lz.r(x, 18, 3, 11, MAD[2])
    for (dx, dy, rr) in [(10, 9, 5), (17, 10, 5.5), (25, 9, 5), (21, 5, 4)]: disco(lz, dx, dy, rr, LANA)
    lz.r(30, 11, 7, 2, HIERRO[3]); lz.r(29, 12, 2, 2, MAD[2])
    lz.contorno(); return lz
guardar('in_mesa_esquileo', mesa_esquileo())

def sacos_lana():
    lz = L(28, 26)
    for (x, y) in [(2, 6), (14, 6), (8, 0)]:
        for j in range(18):
            for i in range(12):
                if ((i - 6) / 6) ** 2 + ((j - 10) / 9) ** 2 <= 1: lz.p(x + i, y + j, (210, 200, 180) if i < 6 else (184, 172, 150))
        disco(lz, x + 6, y + 2, 3.2, LANA)
    lz.contorno(); return lz
guardar('in_sacos_lana', sacos_lana())
guardar('in_saltos', saltos()); guardar('in_diana', diana())
print('interiores', len(man))

# =================================================================================================
# FILA 4: capas de las viñetas de trabajo a la resolución del A1 (48x64)
# =================================================================================================
def capa_horca(k):
    lz = L(48, 64)
    # mango desde las manos (28, 40) hacia la punta, que sube con la horcada
    punta = [(44, 52), (44, 38), (40, 22), (44, 46)][k]
    linea(lz, 26, 44, punta[0], punta[1], MAD[3], 2)
    ang = math.atan2(punta[1] - 44, punta[0] - 26)
    for d in (-3, -1, 1, 3):
        ox, oy = -math.sin(ang) * d, math.cos(ang) * d
        linea(lz, punta[0] + ox, punta[1] + oy, punta[0] + ox + math.cos(ang) * 5, punta[1] + oy + math.sin(ang) * 5, HIERRO[3], 1)
    if k in (0, 1, 3):
        for (dx, dy) in [(3, -2), (6, 0), (4, 2), (8, -3), (1, 0), (6, -5)]: lz.r(punta[0] + dx - 3, punta[1] + dy - 2, 2, 2, HENO[3 if (dx + dy) % 2 else 2])
    if k == 2:
        for (x, y) in [(42, 12), (46, 16), (38, 10), (44, 8), (40, 16)]: lz.r(x, y, 2, 2, HENO[3]); lz.p(x + 1, y, HENO[4])
    return lz
for k in range(4): guardar1(f'acc_horca{k}', capa_horca(k))

def capa_lana(k):
    lz = L(48, 64)
    cx, cy = [(32, 40), (33, 39), (40, 36), (32, 41)][k]
    for (dx, dy, rr) in [(0, 0, 5), (5, 1, 5), (-4, 2, 4), (2, -4, 4)]: disco(lz, cx + dx, cy + dy, rr, LANA)
    lz.contorno((120, 110, 100))
    if k == 2:
        for (x, y) in [(46, 30), (44, 26), (47, 36)]: lz.p(x, y, LUZ[4])
    return lz
for k in range(4): guardar1(f'acc_lana{k}', capa_lana(k))

cerrar('d10')
