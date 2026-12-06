"""Arte del Distrito 9 con el aspecto de D09-cereales.png (lámina del propietario).

Uso: python3 -I scripts/py/d9_plano.py && python3 -I scripts/py/arte_d9.py
Salida: public/arte/d9/*.png + manifiesto.json

Fila 1 (exterior): el suelo se pinta de una pieza desde el plano: hierba verde viva con flores, trigales
dorados de espigas apretadas (con su cara delantera y las espigas de la fila de atrás asomando), rastrojo
segado en surcos, caminos de canto rodado gris, tierra, andén y vía. Encima, piezas sueltas: árboles de
copa redonda (algunos con fruta), vallas de troncos, espantapájaros, gavillas, girasoles, pacas, sacos,
carro del grano, pozo, monumento de la espiga, farolas negras. Edificios: casas de piedra crema con teja
roja, ventanas con postigos verdes y jardineras; granero rojo con la trilladora; silos de chapa con
tuberías; Cooperativa de Granos de piedra con pizarra y estandartes verdes; Salón Cívico de columnas;
molino de viento de piedra; panadería y tienda de semillas; puestos del Mercado de Semillas con toldo
verde y blanco.
Filas 2 y 3 (interiores): paredes de tablas, de piedra y de revoque con zócalo; suelos de tablas, losas y
paja; muebles de la lámina. Fila 4: capas de «hoz» y «horca» para las viñetas de trabajo.
"""
import math, os, sys, json
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import *
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion

salida('d9')
PL = json.load(open('src/game/d9.json'))
PLANO = PL['plano']; GH, GW = len(PLANO), len(PLANO[0])
def at(x, y): return PLANO[y][x] if 0 <= x < GW and 0 <= y < GH else 'T'
def osc2(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3])

# ---------------------------------------------------------------- rampas medidas en D09-cereales.png
HIERBA = [(40, 72, 34), (62, 104, 40), (90, 138, 44), (122, 166, 52), (156, 190, 62), (190, 210, 84), (220, 228, 124)]
TRIGO = [(112, 72, 26), (158, 108, 36), (200, 148, 52), (226, 182, 72), (242, 210, 106), (252, 236, 160)]
PAJA = [(140, 110, 62), (180, 148, 92), (206, 176, 116), (222, 196, 138), (236, 214, 162)]
TIERRA = [(124, 92, 60), (176, 134, 88), (204, 160, 108), (222, 180, 128), (236, 198, 148), (246, 214, 168)]
CANTO = [(66, 64, 66), (104, 100, 100), (138, 134, 130), (162, 158, 152), (186, 182, 174), (210, 206, 198)]
PIEDRA9 = [(84, 70, 58), (140, 124, 104), (184, 168, 140), (208, 194, 166), (224, 212, 186), (240, 232, 212)]
TEJA9 = [(84, 30, 24), (130, 46, 34), (170, 66, 44), (198, 92, 58), (220, 122, 80), (238, 156, 108)]
ROJO_G = [(74, 26, 22), (116, 38, 30), (152, 52, 40), (178, 70, 50), (200, 94, 66), (220, 124, 92)]
PIZ9 = [(40, 42, 50), (62, 66, 76), (86, 90, 102), (110, 114, 124), (140, 144, 152), (170, 172, 178)]
METAL = [(64, 68, 74), (98, 104, 110), (134, 140, 144), (166, 170, 172), (196, 198, 198), (226, 226, 222)]
VERDE_B = [(22, 54, 36), (34, 82, 50), (48, 112, 64), (74, 142, 84), (110, 170, 104)]
ORO = [(140, 92, 28), (198, 146, 40), (236, 194, 70), (250, 226, 126)]
MAD = [(42, 30, 24), (92, 62, 40), (140, 96, 56), (176, 122, 66), (204, 154, 86), (230, 196, 120)]
HOJA = [(20, 50, 36), (32, 76, 40), (52, 104, 44), (84, 136, 48), (124, 166, 54), (166, 194, 66), (206, 216, 110)]
FLOR = [(250, 246, 236), (236, 150, 186), (246, 196, 214), (214, 110, 160), (250, 214, 96), (170, 150, 230)]
GIRASOL = [(150, 90, 20), (214, 150, 30), (246, 196, 50), (255, 226, 110)]
CREMA = [(128, 110, 88), (180, 160, 128), (214, 196, 160), (228, 212, 178), (238, 226, 196), (248, 240, 218)]
BLANCO = [(140, 140, 140), (196, 196, 194), (224, 224, 220), (242, 242, 238), (254, 254, 252)]
HARINA = [(186, 178, 164), (214, 208, 196), (234, 230, 220), (246, 244, 238), (255, 254, 250)]
PAN = [(110, 56, 24), (156, 86, 36), (196, 124, 56), (222, 160, 84), (240, 196, 124)]

T = 20

# =================================================================================================
# SUELO (fila 1)
# =================================================================================================
PW, PH = GW * T, GH * T
S = L(PW, PH)
g = np.random.default_rng(909)
def px(m): return np.kron(m, np.ones((T, T), bool))
def plaza(x, y): return 16 <= x <= 43 and 13 <= y <= 28

SUELOS = '.y:=w'
BASE = {}
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c in '=:_|,.y': pass
        elif c in 'wRY': c = 'w'
        elif c == 'g': c = 'y'
        elif c in 'Tuf': c = '.'
        elif c in 'AV': c = ':'
        elif c == '#': c = '=' if plaza(x, y) else '.'
        else:
            vec = [at(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            c = max(list(SUELOS), key=lambda k: vec.count(k) + (0.4 if k == '.' else 0))
            if vec.count(c) == 0: c = '=' if plaza(x, y) else '.'
        BASE[(x, y)] = c
def base(x, y): return BASE.get((x, y), '.')
def mb(chars):
    m = np.zeros((GH, GW), bool)
    for (x, y), c in BASE.items():
        if c in chars: m[y, x] = True
    return m

# ---------------------------------------------------------------- hierba verde viva: manchas suaves, briznas y flores
campo = gaussian_filter(g.random((PH, PW)), 12); campo = (campo - campo.min()) / (campo.max() - campo.min())
fino = g.random((PH, PW))
verde = px(mb('.,'))
idx = np.clip((campo * 2.6 + 2.3 + (fino - 0.5) * 1.2).round(), 0, 6).astype(int)
for k in range(7): S.a[(idx == k) & verde] = (*HIERBA[k], 255)
for _ in range(PW * PH // 24):
    x, y = int(g.integers(PW)), int(g.integers(2, PH))
    if verde[y, x]:
        k = idx[y, x]
        if k >= 1: S.p(x, y, HIERBA[min(k + 1, 6)]); S.p(x, y - 1, HIERBA[min(k + 2, 6)])
for _ in range(PW * PH // 220):
    x, y = int(g.integers(1, PW - 1)), int(g.integers(3, PH))
    if verde[y, x] and idx[y, x] >= 2:
        k = idx[y, x]; S.p(x, y, HIERBA[k - 2]); S.p(x - 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x + 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x, y - 2, HIERBA[min(k + 2, 6)])
def florecilla(x, y, f):
    S.p(x, y, f); S.p(x - 1, y, osc2(f, 0.85)); S.p(x + 1, y, osc2(f, 0.85)); S.p(x, y - 1, f); S.p(x, y + 1, osc2(f, 0.7)); S.p(x, y, (250, 220, 90))
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        n = int(g.integers(5, 9)) if c == ',' else (1 if base(x, y) == '.' and c not in 'T#' and g.random() < 0.2 else 0)
        for _ in range(n):
            florecilla(x * T + int(g.integers(2, T - 2)), y * T + int(g.integers(2, T - 2)), FLOR[int(g.integers(len(FLOR)))])

# ---------------------------------------------------------------- tierra y rastrojo
def tierra(mask, ramp, sem):
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    n = gaussian_filter(r.random((PH, PW)), 3); n = (n - n.min()) / (n.max() - n.min())
    for y, x in zip(ys, xs):
        k = 2 + int(n[y, x] * 2.6) + (1 if r.random() < 0.08 else 0) - (1 if r.random() < 0.06 else 0)
        S.a[y, x] = (*ramp[max(1, min(len(ramp) - 1, k))], 255)
    for _ in range(len(ys) // 60):
        i = int(r.integers(len(ys))); y, x = ys[i], xs[i]
        S.r(x, y, 2, 1, ramp[0]); S.p(x, y - 1, ramp[-1])
cam = px(mb(':')); tierra(cam, TIERRA, 3)
ras = px(mb('y')); tierra(ras, PAJA, 4)
ys, xs = np.nonzero(ras)
for y, x in zip(ys, xs):                                       # surcos de tallos cortados
    if y % 5 == 0 and (x * 7 + y) % 3: S.p(x, y, TRIGO[3] if x % 2 else TRIGO[2]); S.p(x, y + 1, PAJA[0])
    elif y % 5 == 2 and (x * 3 + y) % 7 == 0: S.p(x, y, TRIGO[4])

# ---------------------------------------------------------------- canto rodado gris (Voronoi con junta oscura)
def cantos(mask, ramp, sem, sx=8, sy=7):
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    cw, chh = PW // sx + 3, PH // sy + 3
    jx = r.uniform(-2.2, 2.2, (chh, cw)); jy = r.uniform(-1.8, 1.8, (chh, cw)); tono = r.choice([2, 3, 3, 3, 4], (chh, cw))
    gx, gy = xs // sx, ys // sy
    d1 = np.full(len(xs), 1e9); d2 = np.full(len(xs), 1e9); best = np.zeros((len(xs), 2), int); cxb = np.zeros(len(xs)); cyb = np.zeros(len(xs))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx_, cy_ = gx + dx, gy + dy
            ok = (cx_ >= 0) & (cy_ >= 0)
            cx_c, cy_c = np.clip(cx_, 0, cw - 1), np.clip(cy_, 0, chh - 1)
            ccx = cx_c * sx + sx / 2 + jx[cy_c, cx_c] + ((cy_c % 2) * sx / 2)
            ccy = cy_c * sy + sy / 2 + jy[cy_c, cx_c]
            d = np.where(ok, np.hypot((xs - ccx) * 0.95, ys - ccy), 1e9)
            nuevo = d < d1
            d2 = np.where(nuevo, d1, np.minimum(d2, d))
            best[nuevo] = np.stack([cx_c, cy_c], 1)[nuevo]; cxb = np.where(nuevo, ccx, cxb); cyb = np.where(nuevo, ccy, cyb)
            d1 = np.where(nuevo, d, d1)
    t = tono[best[:, 1], best[:, 0]]
    junta = (d2 - d1) < 1.3
    rel = (xs - cxb) + (ys - cyb)
    col = np.array(ramp)[t]
    col = np.where((rel < -2.6)[:, None], np.array(ramp)[np.minimum(t + 1, 5)], col)
    col = np.where((rel > 2.8)[:, None], np.array(ramp)[t - 1], col)
    col = np.where(junta[:, None], np.array([88, 80, 70]), col)
    S.a[ys, xs, :3] = col; S.a[ys, xs, 3] = 255
    for _ in range(len(ys) // 900):                            # hierbajos entre los cantos
        i = int(r.integers(len(ys)))
        if junta[i]: S.p(xs[i], ys[i], HIERBA[3]); S.p(xs[i] + 1, ys[i] - 1, HIERBA[4])
adq = px(mb('=')); cantos(adq, CANTO, 5)
# bordillo de canto más oscuro donde el empedrado toca la hierba
for (m, ramp) in ((adq, CANTO), (cam, TIERRA), (ras, PAJA)):
    fuera = binary_dilation(m, iterations=2) & ~m & verde
    ys, xs = np.nonzero(fuera)
    for y, x in zip(ys, xs):
        if g.random() < 0.4: S.p(x, y, HIERBA[1])
    borde = m & ~binary_erosion(m)
    ys, xs = np.nonzero(borde)
    for y, x in zip(ys, xs):
        if g.random() < 0.12: S.p(x, y, HIERBA[4]); S.p(x, y - 1, HIERBA[5])
ys, xs = np.nonzero(adq & ~binary_erosion(adq, iterations=1) & binary_dilation(verde, iterations=1))
for y, x in zip(ys, xs): S.a[y, x, :3] = CANTO[1]

# ---------------------------------------------------------------- trigales: espigas apretadas, cara delantera y espigas
# de la fila de atrás asomando por encima (profundidad)
TR = mb('w'); trig = px(TR)
viento = gaussian_filter(g.random((PH, PW)), 16); viento = (viento - viento.min()) / (viento.max() - viento.min())
ys, xs = np.nonzero(trig)
S.a[ys, xs, :3] = np.where((viento[ys, xs] > 0.5)[:, None], np.array(TRIGO[1]), np.array(TRIGO[0])); S.a[ys, xs, 3] = 255
def espiga(x, y, k):
    """Espiga de 2x5 px con tallo; k = brillo (0..2)."""
    a, b, c = TRIGO[min(5, 3 + k)], TRIGO[min(5, 2 + k)], TRIGO[1 + k // 2]
    S.p(x, y, a); S.p(x + 1, y, b)
    S.p(x, y + 1, b); S.p(x + 1, y + 1, a if k else b)
    S.p(x, y + 2, a); S.p(x + 1, y + 2, b)
    S.p(x, y + 3, c); S.p(x + 1, y + 3, b)
    S.p(x, y + 4, c); S.p(x, y + 5, TRIGO[1])
    if k == 2: S.p(x, y - 1, TRIGO[5])
def es_trigo(x, y): return 0 <= x < GW and 0 <= y < GH and TR[y, x]
for y0 in range(-4, PH, 4):
    for x0 in range(0, PW, 3):
        x = x0 + int(g.integers(-1, 2)); y = y0 + int(g.integers(-1, 2)) + ((x0 // 3) % 2) * 2
        cx_, cy_ = x // T, (y + 5) // T
        if not es_trigo(cx_, cy_): continue
        if y + 5 >= (cy_ + 1) * T - 6 and not es_trigo(cx_, cy_ + 1): continue    # deja la cara delantera
        v = viento[min(PH - 1, max(0, y)), min(PW - 1, x)]
        espiga(x, y, 2 if v > 0.62 else 1 if v > 0.3 else 0)
# cara delantera: tallos de perfil y sombra al pie
for cy in range(GH):
    for cx in range(GW):
        if not TR[cy, cx] or es_trigo(cx, cy + 1): continue
        x0, y0 = cx * T, cy * T + T - 7
        for i in range(T):
            for j in range(7):
                k = (i + cx * 3) % 3
                c = TRIGO[0] if k == 2 else TRIGO[1] if j > 3 else TRIGO[2]
                if j == 0 and k != 2: c = TRIGO[3]
                S.p(x0 + i, y0 + j, c)
        abajo = at(cx, cy + 1)
        if abajo != '#':
            for i in range(T):
                for j in range(3):
                    yy = cy * T + T + j
                    if yy < PH: S.a[yy, x0 + i, :3] = (S.a[yy, x0 + i, :3] * (0.62 + j * 0.12)).astype(np.uint8)
# lados: tallos más oscuros
for cy in range(GH):
    for cx in range(GW):
        if not TR[cy, cx]: continue
        for (dx, xx) in ((-1, cx * T), (1, cx * T + T - 2)):
            if es_trigo(cx + dx, cy): continue
            for j in range(T): S.r(xx, cy * T + j, 2, 1, TRIGO[0] if j % 3 else TRIGO[1])

# ---------------------------------------------------------------- andén y vía (como en el 10)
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

# ---------------------------------------------------------------- oclusión al pie de los edificios
for e in PL['edificios']:
    for i in range(e['w'] * T):
        for j in range(4):
            xx, yy = e['x'] * T + i, (e['y'] + e['h']) * T + j
            if xx < PW and yy < PH: S.a[yy, xx, :3] = (S.a[yy, xx, :3] * (0.7 + j * 0.08)).astype(np.uint8)

Image.fromarray(S.a, 'RGBA').save(f'{kit.OUT}/suelo.png', optimize=True)
man['suelo'] = {'w': S.w, 'h': S.h, 'escala': 2}
print('suelo', S.w, 'x', S.h)

def textura(nombre, ramp, sem, tallos=False):
    lz = L(64, 64, envolver=True); r = np.random.default_rng(sem)
    lz.r(0, 0, 64, 64, ramp[2])
    for _ in range(1400):
        x, y = int(r.integers(64)), int(r.integers(64)); lz.p(x, y, ramp[int(r.integers(1, 4))])
    if tallos:
        for y in range(0, 64, 5):
            for x in range(64):
                if (x * 7 + y) % 3: lz.p(x, y, TRIGO[3] if x % 2 else TRIGO[2]); lz.p(x, y + 1, ramp[0])
    guardar(nombre, lz, textura=True)
textura('in_suelo_rastrojo', PAJA, 7, True)

#### PIEZAS
# =================================================================================================
# PIEZAS CON ALTURA (fila 1)
# =================================================================================================
for k in range(3): guardar(f'arbol{k}', arbol(1900 + k * 41, HOJA, alto=66 + k * 3, ancho=54))
def arbol_fruta(sem):
    lz = arbol(sem, HOJA, alto=64, ancho=52); r = np.random.default_rng(sem)
    for _ in range(22):
        x, y = int(r.integers(6, 46)), int(r.integers(6, 36))
        if lz.a[y, x, 3] and lz.a[y, x, :3].tolist() != list(O):
            lz.r(x, y, 2, 2, (220, 90, 50)); lz.p(x, y, (250, 160, 100))
    return lz
for k in range(2): guardar(f'frutal{k}', arbol_fruta(1977 + k * 13))

def matorral(sem, flor):
    lz = L(28, 22); r = np.random.default_rng(sem)
    for _ in range(10): disco(lz, r.uniform(7, 21), r.uniform(8, 15), r.uniform(4, 6.5), HOJA)
    for _ in range(14):
        x, y = int(r.integers(5, 23)), int(r.integers(4, 16))
        if lz.a[y, x, 3]: lz.p(x, y, flor[2]); lz.p(x + 1, y, flor[1]); lz.p(x, y + 1, flor[1])
    lz.contorno(); return lz
guardar('flores0', matorral(31, [(150, 56, 96), (214, 110, 160), (246, 196, 214)]))
guardar('flores1', matorral(37, [(170, 130, 40), (240, 196, 60), (255, 232, 140)]))
guardar('seto0', matorral(41, [(46, 100, 50), (70, 130, 60), (100, 160, 70)]))

def valla_h():
    lz = L(20, 22)
    for y in (7, 14):
        lz.r(0, y, 20, 3, MAD[3]); lz.hl(0, y, 20, MAD[5]); lz.hl(0, y + 2, 20, MAD[1])
    lz.r(8, 2, 4, 19, MAD[3]); lz.vl(8, 2, 19, MAD[4]); lz.vl(11, 2, 19, MAD[1]); lz.hl(8, 2, 4, MAD[5])
    lz.contorno(); return lz
def valla_v():
    lz = L(20, 40)
    lz.r(8, 0, 4, 26, MAD[3]); lz.vl(8, 0, 26, MAD[5]); lz.vl(11, 0, 26, MAD[1])
    lz.r(7, 20, 6, 19, MAD[3]); lz.vl(7, 20, 19, MAD[4]); lz.vl(12, 20, 19, MAD[1]); lz.hl(7, 20, 6, MAD[5])
    lz.contorno(); return lz
guardar('valla_h', valla_h()); guardar('valla_v', valla_v())

def espantapajaros():
    """Espantapájaros de la lámina: palo en cruz, camisa remendada, sombrero de paja y paja asomando."""
    lz = L(30, 50)
    lz.r(14, 14, 3, 36, MAD[2]); lz.vl(14, 14, 36, MAD[3])
    lz.r(2, 20, 26, 3, MAD[2]); lz.hl(2, 20, 26, MAD[4])
    for y in range(20, 36):                                                  # camisa
        ww = 8 if y < 30 else 7
        for x in range(15 - ww, 16 + ww):
            lz.p(x, y, (170, 70, 52) if (x + y // 3) % 7 else (120, 50, 40))
    lz.r(8, 24, 6, 5, (96, 120, 170)); lz.hl(8, 24, 6, (130, 150, 196))       # remiendo
    for x in (2, 4, 26, 28): lz.vl(x, 22, 4, TRIGO[3])
    for x in range(10, 22, 2): lz.vl(x, 36, 3, TRIGO[3 if x % 4 else 2])
    disco(lz, 15.5, 14, 5, [(150, 110, 70), (200, 160, 110), (226, 190, 140), (238, 206, 160), (246, 222, 184)])   # cabeza de saco
    lz.p(13, 13, O); lz.p(18, 13, O); lz.hl(14, 16, 4, (120, 80, 50))
    lz.r(5, 8, 22, 3, TRIGO[3]); lz.hl(5, 8, 22, TRIGO[4]); lz.hl(5, 10, 22, TRIGO[1])                 # ala del sombrero
    lz.r(10, 2, 12, 7, TRIGO[3]); lz.hl(10, 2, 12, TRIGO[4]); lz.hl(10, 7, 12, (160, 60, 40))          # copa y cinta
    lz.contorno(); return lz
guardar('espantapajaros', espantapajaros())

def gavilla(sem=0):
    lz = L(22, 30); r = np.random.default_rng(sem)
    for i in range(16):                                                       # tallos abiertos abajo
        x0 = 4 + i; lean = (i - 7.5) * 0.35
        for j in range(16):
            y = 28 - j; x = int(round(x0 + lean * (1 - j / 16) * 2))
            lz.p(x, y, TRIGO[2] if i % 3 else TRIGO[1])
    lz.r(5, 15, 12, 2, (150, 100, 40)); lz.hl(5, 15, 12, (196, 140, 60))       # atadura
    for _ in range(26):                                                       # espigas arriba
        x, y = int(r.uniform(3, 19)), int(r.uniform(1, 13))
        lz.r(x, y, 2, 3, TRIGO[int(r.integers(3, 6))]); lz.p(x, y + 3, TRIGO[1])
    lz.contorno(); return lz
guardar('gavilla', gavilla(3)); guardar('gavilla1', gavilla(8))

def girasoles(sem):
    lz = L(22, 40); r = np.random.default_rng(sem)
    flores = [(5, 6), (15, 3), (10, 12), (17, 14)]
    for (fx, fy) in flores:
        linea(lz, fx, fy + 4, fx + int(r.integers(-1, 2)), 39, (60, 110, 50), 1)
        for (lx, ly, d) in [(fx - 4, fy + 16, -1), (fx + 2, fy + 21, 1)]:
            for k in range(4): lz.p(lx + k * d * -1 if d < 0 else lx + k, ly - (k // 2), HOJA[3]); lz.p(lx + k, ly + 1, HOJA[2])
    for (fx, fy) in flores:
        for a in range(0, 360, 30):
            x = fx + round(4.2 * math.cos(math.radians(a))); y = fy + round(3.6 * math.sin(math.radians(a)))
            lz.r(x, y, 2, 2, GIRASOL[2] if a < 180 else GIRASOL[3])
        disco(lz, fx + 0.5, fy + 0.5, 2.4, [(50, 30, 16), (80, 50, 24), (110, 70, 30), (130, 86, 40), (150, 100, 50)])
    lz.contorno(); return lz
guardar('girasoles0', girasoles(1)); guardar('girasoles1', girasoles(2))

def heno(ancho=22):
    lz = L(ancho, 18); r = np.random.default_rng(ancho)
    HE = [(116, 84, 30), (172, 130, 40), (212, 170, 56), (234, 202, 84), (248, 228, 130)]
    lz.r(1, 3, ancho - 2, 14, HE[2]); lz.hl(1, 3, ancho - 2, HE[4]); lz.r(1, 4, ancho - 2, 3, HE[3])
    for _ in range(ancho * 4):
        x, y = int(r.integers(1, ancho - 1)), int(r.integers(4, 16)); lz.p(x, y, HE[int(r.integers(1, 5))])
    for x in (ancho // 3, 2 * ancho // 3): lz.vl(x, 3, 14, (120, 70, 40)); lz.vl(x + 1, 3, 14, (160, 100, 56))
    lz.hl(1, 16, ancho - 2, HE[0])
    lz.contorno(); return lz
guardar('heno', heno())

def saco(marca=True, color=None):
    lz = L(16, 18)
    c = color or [(232, 214, 170), (214, 194, 148), (184, 162, 120)]
    for y in range(3, 17):
        for x in range(2, 14):
            if ((x - 8) / 6.2) ** 2 + ((y - 11) / 7) ** 2 <= 1 or (y < 6 and 5 < x < 11):
                lz.p(x, y, c[0] if x < 7 else c[1] if x < 11 else c[2])
    lz.hl(5, 5, 6, (150, 120, 80))
    if marca:                                                                 # espiga estampada
        lz.vl(8, 9, 6, (150, 100, 40))
        for k in range(3): lz.p(7, 10 + k * 2, (170, 120, 50)); lz.p(9, 10 + k * 2, (170, 120, 50))
    lz.contorno(); return lz
def sacos():
    lz = L(36, 26)
    lz.pegar(saco(), 2, 8); lz.pegar(saco(), 18, 8); lz.pegar(saco(), 10, 1)
    return lz
guardar('sacos', sacos())
def sacos_reparto():
    lz = L(36, 30)
    lz.pegar(saco(), 1, 12); lz.pegar(saco(), 12, 12); lz.pegar(saco(), 22, 11); lz.pegar(saco(), 6, 4); lz.pegar(saco(), 17, 3)
    return lz
guardar('sacos_reparto', sacos_reparto())

def barril(flores=False):
    lz = L(16, 26 if flores else 20); o = 6 if flores else 0
    for y in range(1, 19):
        ww = 6 + (1 if 3 < y < 16 else 0)
        for x in range(8 - ww, 8 + ww): lz.p(x, y + o, MAD[4] if x < 6 else MAD[3] if x < 11 else MAD[2])
    for y in (4, 14): lz.hl(2, y + o, 12, HIERRO[2])
    lz.r(3, 1 + o, 10, 2, MAD[1])
    if flores:
        r = np.random.default_rng(4)
        for _ in range(7): disco(lz, r.uniform(3, 13), r.uniform(3, 7), r.uniform(2.2, 3.4), HOJA)
        for _ in range(8):
            x, y = int(r.uniform(2, 14)), int(r.uniform(1, 7))
            if lz.a[y, x, 3]: lz.p(x, y, FLOR[int(r.integers(1, 6))])
    lz.contorno(); return lz
guardar('barril', barril()); guardar('barril_flores', barril(True))

def carro():
    """Carro de mano con el grano: caja de tablas, dos ruedas de radios y varas."""
    lz = L(40, 30)
    linea(lz, 30, 20, 39, 25, MAD[2], 2)
    lz.r(4, 8, 28, 13, MAD[3]); lz.hl(4, 8, 28, MAD[5]); for_ = None
    for y in (12, 16): lz.hl(4, y, 28, MAD[1])
    lz.vl(4, 8, 13, MAD[4]); lz.vl(31, 8, 13, MAD[1])
    for _ in range(60):
        x, y = int(np.random.default_rng(_).uniform(5, 31)), int(np.random.default_rng(_ + 99).uniform(3, 9))
        lz.p(x, y, TRIGO[int(_ % 3) + 2])
    for (dx, dy, rr) in [(9, 6, 4), (18, 5, 5), (26, 6, 4)]: disco(lz, dx, dy, rr, [TRIGO[0], TRIGO[2], TRIGO[3], TRIGO[4], TRIGO[5]])
    for cx in (10, 26):
        for a in range(0, 360, 15):
            lz.p(cx + round(6 * math.cos(math.radians(a))), 22 + round(6 * math.sin(math.radians(a))), MAD[1])
            lz.p(cx + round(5 * math.cos(math.radians(a))), 22 + round(5 * math.sin(math.radians(a))), MAD[3])
        for a in range(0, 180, 45): linea(lz, cx - round(4 * math.cos(math.radians(a))), 22 - round(4 * math.sin(math.radians(a))), cx + round(4 * math.cos(math.radians(a))), 22 + round(4 * math.sin(math.radians(a))), MAD[2], 1)
        lz.r(cx - 1, 21, 2, 2, HIERRO[2])
    lz.contorno(); return lz
guardar('carro', carro())

def pozo():
    """Pozo de piedra con tejadillo de teja, torno y cubo."""
    lz = L(34, 50)
    for x in (4, 28): lz.r(x, 10, 3, 24, MAD[2]); lz.vl(x, 10, 24, MAD[4])
    tejado(lz, 0, 2, 34, 12, TEJA9, 51)
    lz.r(7, 18, 20, 2, MAD[3]); lz.r(15, 19, 1, 8, (150, 130, 100)); lz.r(13, 26, 5, 5, MAD[3]); lz.hl(13, 26, 5, HIERRO[3])
    cx, cy = 17, 38
    for y in range(cy - 6, cy + 11):
        for x in range(3, 31):
            d = ((x - cx) / 14) ** 2 + ((y - cy) / 6) ** 2
            if y <= cy and d > 1: continue
            if y > cy and not (3 <= x < 31): continue
            if y <= cy and d < 0.55: lz.p(x, y, (30, 40, 50)); continue
            lz.p(x, y, PIEDRA9[4] if y < cy - 2 else PIEDRA9[3])
    mamposteria(lz, 3, cy, 28, 11, PIEDRA9, 17, junta=PIEDRA9[1])
    lz.contorno(); return lz
guardar('pozo', pozo())

def monumento():
    """Pedestal de piedra con una gran espiga dorada (centro de la plaza)."""
    lz = L(34, 64)
    sillar_ = PIEDRA9
    lz.r(3, 46, 28, 16, sillar_[3]); lz.hl(3, 46, 28, sillar_[5]); lz.r(3, 58, 28, 4, sillar_[2]); lz.vl(30, 46, 16, sillar_[1])
    lz.r(8, 34, 18, 13, sillar_[4]); lz.hl(8, 34, 18, sillar_[5]); lz.vl(25, 34, 13, sillar_[2])
    lz.r(11, 39, 12, 5, ORO[1]); lz.hl(11, 39, 12, ORO[3])
    lz.r(16, 8, 3, 27, ORO[1]); lz.vl(16, 8, 27, ORO[3])
    for k in range(7):
        for s in (-1, 1):
            y = 6 + k * 4
            for j in range(4):
                x = 17 + s * (2 + j // 2) - (1 if s < 0 else 0)
                lz.r(x, y + j - (j // 2), 2, 2, ORO[2] if j < 2 else ORO[1])
            lz.p(17 + s * 3, y, ORO[3])
    lz.r(16, 2, 3, 5, ORO[2]); lz.p(17, 1, ORO[3])
    linea(lz, 14, 30, 8, 22, ORO[1], 2); linea(lz, 20, 30, 26, 22, ORO[1], 2)
    lz.contorno(); return lz
guardar('monumento', monumento())

def farola():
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

def ic_espiga(lz, x, y, c=(150, 100, 30)):
    lz.vl(x + 5, y + 1, 9, c)
    for k in range(4): lz.p(x + 4, y + 1 + k * 2, c); lz.p(x + 6, y + 1 + k * 2, c); lz.p(x + 3, y + 2 + k * 2, c); lz.p(x + 7, y + 2 + k * 2, c)
    lz.p(x + 5, y, c)

def tablon():
    lz = L(40, 34)
    for x in (4, 33): lz.r(x, 12, 3, 22, MAD[2]); lz.vl(x, 12, 22, MAD[3])
    lz.r(0, 0, 40, 24, O); lz.r(1, 1, 38, 22, MAD[3]); lz.r(3, 3, 34, 18, (110, 80, 52))
    for (x, y, w, h, c) in [(5, 5, 9, 11, (236, 228, 206)), (16, 4, 10, 8, (226, 214, 186)), (28, 6, 7, 12, (240, 234, 214)), (17, 13, 9, 6, (230, 210, 170))]:
        lz.r(x, y, w, h, c); lz.p(x + w // 2, y, (180, 40, 40))
        for k in range(y + 2, y + h - 1, 2): lz.hl(x + 1, k, w - 2, (130, 120, 110))
    ic_espiga(lz, 4, 5, (120, 90, 50))
    lz.contorno(); return lz
guardar('tablon', tablon())

def palanca():
    lz = L(20, 22)
    lz.r(4, 14, 12, 6, HIERRO[1]); lz.hl(4, 14, 12, HIERRO[3])
    linea(lz, 10, 15, 14, 3, HIERRO[2], 2); lz.r(13, 1, 4, 4, (196, 68, 50))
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

def cartel(texto_rojo=True):
    lz = L(22, 32)
    lz.r(10, 12, 3, 20, MAD[2]); lz.vl(10, 12, 20, MAD[4])
    lz.r(0, 0, 22, 16, O); lz.r(1, 1, 20, 14, (236, 228, 206))
    if texto_rojo: lz.r(3, 3, 16, 3, (180, 40, 40))
    for yy in (8, 10, 12): lz.hl(3, yy, 16, (100, 90, 86))
    lz.contorno(); return lz
guardar('cartel_deudor', cartel())

def cajas():
    lz = L(22, 20)
    for (x, y, w, h) in [(1, 7, 12, 12), (10, 2, 11, 10)]:
        lz.r(x, y, w, h, MAD[3]); lz.hl(x, y, w, MAD[5]); lz.vl(x, y, h, MAD[4]); lz.hl(x, y + h - 1, w, MAD[1])
        linea(lz, x + 1, y + 1, x + w - 2, y + h - 2, MAD[2], 1)
    lz.contorno(); return lz
guardar('cajas', cajas())

# trigo de la parcela de {a} según el conflicto «roya» (encima del trigal pintado en el suelo)
def parcela(tipo, sem):
    lz = L(T, 28); r = np.random.default_rng(sem)
    if tipo in ('roya',):
        for x0 in range(0, T, 3):
            for y0 in range(0, 20, 4):
                x = x0 + int(r.integers(-1, 2)); y = y0 + ((x0 // 3) % 2) * 2
                roya = r.random() < 0.55
                a = (196, 104, 40) if roya else TRIGO[3]; b = (150, 70, 30) if roya else TRIGO[2]
                for j in range(5): lz.p(x, y + j, a if j % 2 == 0 else b); lz.p(x + 1, y + j, b)
                lz.p(x, y + 5, TRIGO[1]); lz.p(x, y + 6, TRIGO[0])
        for i in range(T):
            for j in range(21, 28): lz.p(i, j, TRIGO[0] if (i % 3) == 2 else (150, 90, 40) if j > 24 else (176, 110, 50))
    elif tipo == 'segado':
        for i in range(T):
            for j in range(10, 28):
                lz.p(i, j, PAJA[2] if (i + j) % 5 else PAJA[1])
                if j % 5 == 0 and i % 2: lz.p(i, j, TRIGO[3])
        g_ = gavilla(sem)
        mini = L(14, 19); mini.a = np.array(Image.fromarray(g_.a).resize((14, 19), Image.NEAREST)); lz.pegar(mini, 3, 6)
    else:   # quemado
        for i in range(T):
            for j in range(10, 28):
                lz.p(i, j, (40, 34, 32) if (i * 3 + j) % 7 else (70, 60, 52))
                if j % 5 == 0 and i % 2: lz.p(i, j, (26, 22, 22))
        for (x, y) in [(4, 14), (12, 18), (16, 12)]: lz.r(x, y, 2, 2, (200, 90, 40)); lz.p(x, y, (250, 180, 80))
        for (x, y, rr) in [(6, 6, 3), (9, 2, 2.4)]: disco(lz, x, y, rr, [(90, 90, 94), (120, 120, 124), (150, 150, 152), (176, 176, 178), (200, 200, 200)])
    return lz
for k in range(2): guardar(f'trigo_roya{k}', parcela('roya', 70 + k))
guardar('trigo_segado', parcela('segado', 3)); guardar('trigo_quemado', parcela('quemado', 4))
print('piezas del campo', len(man))

#### EDIFICIOS
# =================================================================================================
# EDIFICIOS (fila 1)
# =================================================================================================
ED = {e['id']: e for e in PL['edificios']}
H_ED, ALERO = 104, 48

def humo(lz, x, y):
    for (dx, dy, rr) in [(0, 8, 3.5), (3, 4, 4.2), (-1, 0, 3.4)]:
        disco(lz, x + dx, y + dy, rr, [(176, 176, 180), (210, 210, 214), (232, 232, 236), (246, 246, 248), (255, 255, 255)])

def chimenea9(lz, x, y, h=18, con_humo=True):
    lz.r(x - 1, y, 12, h, O)
    mamposteria(lz, x, y + 3, 10, h - 3, PIEDRA9, x * 7 + y, junta=PIEDRA9[1])
    lz.r(x - 2, y, 14, 4, O); lz.r(x - 1, y + 1, 12, 2, PIEDRA9[4]); lz.hl(x - 1, y + 1, 12, PIEDRA9[5])
    if con_humo: humo(lz, x + 4, y - 11)

def puerta_tablas(lz, x, y, w=18, h=30, ramp=MAD):
    puerta(lz, x, y, w, h, False, ramp)

def macizo(lz, x, y, w=16, flor=None):
    r = np.random.default_rng(x * 7 + y)
    for _ in range(w // 3 + 2): disco(lz, x + r.uniform(3, w - 3), y + r.uniform(4, 7), r.uniform(2.6, 4.2), HOJA)
    for _ in range(w):
        xx, yy = int(x + r.uniform(2, w - 2)), int(y + r.uniform(1, 8))
        if 0 <= xx < lz.w and 0 <= yy < lz.h and lz.a[yy, xx, 3]: lz.p(xx, yy, flor or FLOR[int(r.integers(1, 6))])

def lena(lz, x, y, w=22):
    """Pila de leña contra la pared."""
    for fila in range(3):
        for k in range((w - fila * 4) // 5):
            cx, cy = x + fila * 2 + k * 5 + 2, y - fila * 4
            disco(lz, cx, cy, 2.4, [MAD[1], MAD[2], MAD[3], (210, 170, 120), (230, 196, 150)])
            lz.p(cx, cy, (170, 120, 70))

def girasol_pared(lz, x, y):
    linea(lz, x + 2, y + 6, x + 2, y + 22, (60, 110, 50), 1)
    lz.r(x - 1, y + 12, 3, 2, HOJA[3]); lz.r(x + 3, y + 16, 3, 2, HOJA[3])
    for a in range(0, 360, 30):
        lz.r(x + 2 + round(3.6 * math.cos(math.radians(a))), y + 3 + round(3.2 * math.sin(math.radians(a))), 2, 2, GIRASOL[2])
    disco(lz, x + 2.5, y + 3.5, 2, [(50, 30, 16), (80, 50, 24), (110, 70, 30), (130, 86, 40), (150, 100, 50)])

def zocalo9(lz, W, H):
    for x in range(1, W - 1):
        for y in range(H - 5, H - 1):
            lz.p(x, y, PIEDRA9[1] if (x + (y // 2) * 4) % 9 == 0 or y == H - 2 else PIEDRA9[2])
    lz.hl(0, H - 1, W, O)

def base_casa9(W, H, techo=10, alero=ALERO, sem=0, muro=PIEDRA9, teja=TEJA9, pizarra=False):
    lz = L(W, H)
    mamposteria(lz, 1, alero - 2, W - 2, H - alero + 2, muro, sem, junta=muro[1])
    for xx in (1, W - 6):                                                       # esquinales
        for k, y in enumerate(range(alero, H - 5, 6)):
            ww = 5 if k % 2 == 0 else 4
            xa = xx if xx == 1 else W - 1 - ww
            lz.r(xa, y, ww, 5, muro[5]); lz.hl(xa, y + 5, ww, muro[1])
    lz.vl(0, alero, H - alero, O); lz.vl(W - 1, alero, H - alero, O)
    if pizarra: tejado_losas(lz, 0, techo, W, alero - techo, teja, sem)
    else: tejado(lz, 0, techo, W, alero - techo, teja, sem)
    lz.sombrear(1, alero, W - 2, 4, 0.6); lz.sombrear(1, alero + 4, W - 2, 2, 0.84)
    zocalo9(lz, W, H)
    return lz

def ventana9(lz, x, y, jard=True):
    ventana(lz, x, y, 14, 14, True, True, jard)

PIEDRAS = [PIEDRA9, [(80, 70, 62), (134, 124, 112), (176, 166, 150), (200, 190, 172), (218, 210, 194), (236, 230, 216)],
           [(86, 66, 50), (146, 118, 90), (190, 160, 124), (212, 186, 148), (228, 206, 170), (244, 228, 198)]]
def casa9(w, door, sem, extra=None, muro=PIEDRA9):
    W = w * T; lz = base_casa9(W, H_ED, 10, ALERO, sem, muro)
    chimenea9(lz, (sem * 13) % (W - 30) + 10, 4, 16)
    puerta_tablas(lz, door * T + 1, H_ED - 35, 18, 30)
    cols = [c for c in range(w) if abs(c - door) >= 2][:2]
    for c in cols: ventana9(lz, c * T + 3 + (2 if c < door else 0), ALERO + 12, True)
    if extra == 'girasoles':
        for xx in (door * T - 12, door * T + 24, door * T + 30):
            if 2 <= xx <= W - 8: girasol_pared(lz, xx, H_ED - 30)
    elif extra == 'lena':
        xx = door * T + 22 if door * T + 46 < W else 3
        lena(lz, xx, H_ED - 8)
    elif extra == 'flores':
        for xx in (door * T - 15, door * T + 22):
            if 1 <= xx <= W - 17: macizo(lz, xx, H_ED - 13, 17)
    lz.contorno()
    return lz
for k, cid in enumerate(PL['casas']):
    e = ED[cid]
    guardar(cid, casa9(e['w'], e['puerta'], 900 + k * 37, ['girasoles', 'lena', 'flores'][k % 3], PIEDRAS[(k * 2) % 3]), casillas=e['w'], puerta=e['puerta'])

def letrero9(lz, x, y, w, h, texto, icono_fn=None, fondo=None, tinta=(46, 32, 24), centro=None):
    w = max(w, ancho_letrero(texto))
    if centro is not None: x = centro - w // 2
    x = max(2, min(lz.w - w - 2, x))
    if fondo is None: lz.pegar(tabla_letrero(w, h), x, y)
    else:
        lz.r(x, y, w, h, O); lz.r(x + 1, y + 1, w - 2, h - 2, fondo[1]); lz.r(x + 2, y + 2, w - 4, h - 4, fondo[2]); lz.hl(x + 2, y + 2, w - 4, fondo[3])
    if icono_fn: icono_fn(lz, x + 4, y + (h - 10) // 2)
    def escribir(im):
        d = ImageDraw.Draw(im); f = fuente(14)
        izq, der = (x + 16) * 2, (x + w - 3) * 2
        d.text(((izq + der) / 2, (y + h / 2) * 2 + 1), texto, font=f, fill=tinta, anchor='mm')
    return escribir
def ic_pan(lz, x, y): icono(lz, 'pan', x, y + 1)
def ic_tren(lz, x, y): icono(lz, 'tren', x, y)
def ic_casa(lz, x, y):
    lz.r(x + 1, y + 4, 8, 5, PIEDRA9[3]); linea(lz, x, y + 4, x + 5, y, TEJA9[2], 1); linea(lz, x + 5, y, x + 10, y + 4, TEJA9[2], 1); lz.r(x + 4, y + 6, 2, 3, MAD[2])
def ic_engranaje(lz, x, y, c=(90, 70, 50)):
    for a in range(0, 360, 45):
        lz.r(x + 5 + round(4 * math.cos(math.radians(a))) - 1, y + 5 + round(4 * math.sin(math.radians(a))) - 1, 2, 2, c)
    disco(lz, x + 5.5, y + 5.5, 3, [c, c, c, c, c]); lz.r(x + 5, y + 5, 2, 2, (214, 190, 146))

def estandarte_verde(alto=40, poste=False):
    lz = L(18, alto)
    if poste: lz.r(8, 0, 2, alto, MAD[2]); lz.r(7, 0, 4, 2, ORO[2])
    y0, bh = 2, alto - 8
    lz.r(1, y0, 16, 2, ORO[1]); lz.hl(1, y0, 16, ORO[3])
    for y in range(y0 + 2, y0 + bh):
        for x in range(2, 16):
            if y > y0 + bh - 6 and abs(x - 8.5) < (y - (y0 + bh - 6)) * 1.3: continue
            c = VERDE_B[2]
            if x in (2, 15): c = ORO[2]
            elif x == 3: c = VERDE_B[3]
            elif x == 14: c = VERDE_B[1]
            lz.p(x, y, c)
    ic_espiga(lz, 4, y0 + 6, ORO[2])
    lz.contorno(); return lz
guardar('in_estandarte', estandarte_verde(44))

def acogida():
    e = ED['acogida']; W = e['w'] * T
    lz = base_casa9(W, H_ED, 10, ALERO, 1801)
    chimenea9(lz, W - 26, 4, 16)
    puerta_tablas(lz, e['puerta'] * T + 1, H_ED - 35, 18, 30)
    ventana9(lz, 0 * T + 10, ALERO + 16); ventana9(lz, 5 * T - 4, ALERO + 16)
    farol_pared(lz, e['puerta'] * T + 21, ALERO + 12)
    esc = letrero9(lz, 0, ALERO + 1, 60, 13, 'Acogida', ic_casa, centro=W // 2)
    girasol_pared(lz, 4, H_ED - 30); girasol_pared(lz, W - 10, H_ED - 30)
    lz.contorno(); return lz, esc
lz, esc = acogida(); guardar('acogida', lz, esc, casillas=ED['acogida']['w'], puerta=ED['acogida']['puerta'])

def tienda(id_, texto, icono_fn, sem, escaparate):
    """Tienda de piedra con escaparate encendido (panadería: panes; semillas: sacos y tarros)."""
    e = ED[id_]; W = e['w'] * T
    lz = base_casa9(W, H_ED, 10, ALERO, sem, PIEDRAS[sem % 3])
    chimenea9(lz, 12, 4, 16, id_ == 'pan')
    pxp = e['puerta'] * T + 1
    puerta_tablas(lz, pxp, H_ED - 35, 18, 30)
    # escaparate a la izquierda de la puerta
    x0, x1, y0 = 8, pxp - 8, ALERO + 16
    lz.r(x0 - 2, y0 - 2, x1 - x0 + 4, 30, O); lz.r(x0 - 1, y0 - 1, x1 - x0 + 2, 28, MAD[3]); lz.hl(x0 - 1, y0 - 1, x1 - x0 + 2, MAD[5])
    for j in range(24):
        lz.hl(x0, y0 + j, x1 - x0, LUZ[3] if j < 4 else LUZ[2] if j < 14 else LUZ[1])
    lz.luces.append(((x0 + x1) / 2, y0 + 10, 30))
    lz.hl(x0, y0 + 12, x1 - x0, MAD[2]); lz.hl(x0, y0 + 23, x1 - x0, MAD[2])
    for xx in range(x0 + 2, x1 - 6, 8):
        if escaparate == 'pan':
            lz.r(xx, y0 + 7, 7, 4, PAN[3]); lz.hl(xx, y0 + 7, 7, PAN[4]); lz.hl(xx + 1, y0 + 10, 6, PAN[1])
            disco(lz, xx + 3, y0 + 19, 3, PAN)
        else:
            lz.r(xx, y0 + 5, 5, 7, (220, 226, 226)); lz.r(xx + 1, y0 + 8, 3, 4, TRIGO[3] if xx % 16 else (120, 160, 80))
            lz.pegar(saco(False), xx - 4, y0 + 7) if xx % 16 == x0 % 16 else None
    lz.r(x0 - 3, y0 - 8, x1 - x0 + 6, 6, VERDE_B[2])                           # toldillo verde
    for x in range(x0 - 3, x1 + 3, 6): lz.r(x, y0 - 8, 3, 6, (240, 236, 226))
    lz.hl(x0 - 3, y0 - 9, x1 - x0 + 6, O); lz.hl(x0 - 3, y0 - 2, x1 - x0 + 6, O)
    esc = letrero9(lz, 0, ALERO + 1, 60, 13, texto, icono_fn, centro=W // 2 + 18)
    ventana9(lz, W - 20, ALERO + 18, False)
    lz.pegar(barril_flores_p, W - 18, H_ED - 26) if False else None
    lz.contorno(); return lz, esc
barril_flores_p = barril(True)
lz, esc = tienda('pan', 'Pan y Cereales', ic_pan, 1811, 'pan'); guardar('pan', lz, esc, casillas=ED['pan']['w'], puerta=ED['pan']['puerta'])
lz, esc = tienda('semillas', 'Semillas', lambda l, x, y: ic_espiga(l, x, y), 1823, 'semillas'); guardar('semillas', lz, esc, casillas=ED['semillas']['w'], puerta=ED['semillas']['puerta'])

def granero():
    """Granero rojo de la lámina: tablas rojas con rodapié, hastial con tejado de pizarra gris, estandarte
    con la espiga, portón en cruz abierto con la trilladora y el grano saliendo por la puerta."""
    e = ED['granero']; W = e['w'] * T; H = 128
    lz = L(W, H); cx = W // 2
    alero = H - e['h'] * T + 4
    for y in range(alero, H):
        for x in range(2, W - 2):
            k = x % 6
            lz.p(x, y, ROJO_G[1] if k == 5 else ROJO_G[4] if k == 0 else ROJO_G[3] if (x // 6) % 2 else ROJO_G[2])
    for xx in (2, W - 7): lz.r(xx, alero, 5, H - alero, (238, 230, 214)); lz.vl(xx + 4, alero, H - alero, (196, 186, 170))
    lz.r(2, H - 8, W - 4, 7, ROJO_G[1])
    # hastial y faldones de pizarra
    alto_h = alero - 2
    for j in range(alto_h):
        ww = int((W / 2 - 10) * (j + 1) / alto_h)
        for x in range(cx - ww, cx + ww):
            k = x % 6; lz.p(x, 6 + j, ROJO_G[1] if k == 5 else ROJO_G[4] if k == 0 else ROJO_G[3])
    for j in range(alto_h + 8):
        ww = int((W / 2) * (j + 1) / (alto_h + 6))
        for d in range(9):
            for s in (-1, 1):
                x = cx + s * (ww - d) - (1 if s > 0 else 0)
                if 0 <= x < W and j < H: lz.p(x, j, (238, 230, 214) if d < 2 else PIZ9[3] if d < 4 else PIZ9[2] if d < 7 else PIZ9[1])
    lz.sombrear(2, alero, W - 4, 3, 0.7)
    # estandarte verde con la espiga en el hastial
    b = estandarte_verde(34); lz.pegar(b, cx - 9, 18)
    # portón abierto: interior oscuro con la trilladora y grano
    dw, dh = 54, 50; x0 = e['puerta'] * T + 10 - dw // 2
    lz.r(x0 - 3, H - dh - 3, dw + 6, dh + 3, (238, 230, 214))
    lz.r(x0, H - dh, dw, dh, (50, 34, 26))
    for j in range(dh): lz.hl(x0, H - dh + j, dw, (64, 44, 32) if j < 10 else (50, 34, 26))
    lz.luces.append((x0 + dw / 2, H - dh + 18, 30))
    t = trilladora(30); lz.pegar(t, x0 + 12, H - 34)
    for (gx, gy, rr) in [(x0 + 6, H - 6, 5), (x0 + dw - 8, H - 5, 6), (x0 + dw // 2, H - 3, 5)]:
        disco(lz, gx, gy, rr, [TRIGO[1], TRIGO[2], TRIGO[3], TRIGO[4], TRIGO[5]])
    for half, hx in ((0, x0 - 22), (1, x0 + dw + 3)):                         # hojas abiertas con la cruz
        lz.r(hx, H - dh, 19, dh - 1, ROJO_G[3]); lz.r(hx, H - dh, 19, 3, (238, 230, 214)); lz.r(hx, H - 4, 19, 3, (238, 230, 214))
        lz.vl(hx, H - dh, dh - 1, (238, 230, 214)); lz.vl(hx + 18, H - dh, dh - 1, (238, 230, 214))
        linea(lz, hx + 1, H - dh + 2, hx + 17, H - 5, (238, 230, 214), 2); linea(lz, hx + 17, H - dh + 2, hx + 1, H - 5, (238, 230, 214), 2)
    lz.pegar(sacos(), 4, H - 26) if False else None
    lz.contorno(); return lz

def trilladora(ancho=40):
    """Trilladora de la lámina: tambor de tablas con aros de hierro sobre un bastidor, tolva y grano."""
    lz = L(ancho + 4, 34)
    lz.r(2, 22, ancho, 4, MAD[2]); lz.hl(2, 22, ancho, MAD[4])
    for x in (4, ancho - 2): lz.r(x, 26, 3, 8, MAD[1])
    for y in range(6, 22):
        for x in range(4, ancho):
            t = (y - 6) / 16
            lz.p(x, y, MAD[4] if t < 0.25 else MAD[3] if t < 0.6 else MAD[2])
    for x in range(6, ancho, 5): lz.vl(x, 6, 16, MAD[1])
    for x in (5, ancho - 3): lz.r(x, 5, 3, 18, HIERRO[2]); lz.vl(x, 5, 18, HIERRO[4])
    lz.r(ancho // 2 - 6, 0, 12, 7, MAD[3]); lz.hl(ancho // 2 - 6, 0, 12, MAD[5])
    for (dx, dy) in [(-3, 1), (0, 2), (3, 1)]: lz.r(ancho // 2 + dx, dy, 2, 2, TRIGO[4])
    lz.contorno(); return lz
lz = granero(); guardar('granero', lz, casillas=ED['granero']['w'], puerta=ED['granero']['puerta'])

def silos():
    """Tres silos de chapa con tejado cónico, escalera, tuberías que los unen y una caseta con la
    placa de la espiga; barriles y sacos al pie (lámina, fila 1)."""
    e = ED['silos']; W = e['w'] * T; H = 170
    lz = L(W, H)
    def silo(x0, ancho, alto):
        y0 = H - alto
        for y in range(y0 + 16, H - 2):
            for x in range(x0, x0 + ancho):
                t = (x - x0) / ancho
                c = METAL[4] if t < 0.18 else METAL[5] if t < 0.28 else METAL[3] if t < 0.6 else METAL[2] if t < 0.85 else METAL[1]
                if (y - y0) % 10 == 0: c = osc2(c, 0.82)
                lz.p(x, y, c)
        for j in range(18):                                                   # tejado cónico
            ww = int(ancho / 2 * (j + 1) / 18) + 1
            for x in range(x0 + ancho // 2 - ww, x0 + ancho // 2 + ww):
                t = (x - (x0 + ancho // 2 - ww)) / (2 * ww)
                lz.p(x, y0 + j, METAL[5] if t < 0.3 else METAL[4] if t < 0.6 else METAL[2])
        lz.r(x0 + ancho // 2 - 2, y0 - 3, 4, 4, METAL[3])
        lz.vl(x0 - 1, y0 + 16, H - y0 - 18, O); lz.vl(x0 + ancho, y0 + 16, H - y0 - 18, O)
        for yy in range(y0 + 20, H - 6, 4): lz.hl(x0 + ancho - 9, yy, 6, HIERRO[3])   # escalera
        lz.vl(x0 + ancho - 9, y0 + 18, H - y0 - 22, HIERRO[2]); lz.vl(x0 + ancho - 4, y0 + 18, H - y0 - 22, HIERRO[2])
    silo(6, 44, 150); silo(56, 44, 160); silo(118, 40, 132)
    # tuberías
    for (x0, x1, y) in [(28, 78, 24), (78, 136, 50)]:
        lz.r(x0, y, x1 - x0, 6, METAL[3]); lz.hl(x0, y, x1 - x0, METAL[5]); lz.hl(x0, y + 5, x1 - x0, METAL[1])
    lz.r(104, 50, 6, 60, METAL[3]); lz.vl(104, 50, 60, METAL[5]); lz.vl(109, 50, 60, METAL[1])
    # placa de la espiga en el silo del centro
    lz.r(66, 70, 24, 28, O); lz.r(67, 71, 22, 26, (214, 190, 146)); lz.r(68, 72, 20, 24, (236, 216, 176))
    ic_espiga(lz, 72, 78, (150, 100, 30)); ic_espiga(lz, 74, 80, (150, 100, 30))
    # compuertas abajo
    for x in (22, 72, 132): lz.r(x, H - 22, 14, 18, HIERRO[2]); lz.hl(x, H - 22, 14, HIERRO[4]); lz.r(x + 5, H - 14, 4, 4, ORO[2])
    for (x, f) in [(2, barril()), (36, barril()), (92, saco()), (100, saco())]: lz.pegar(f, x, H - f.h)
    lz.contorno(); return lz
lz = silos(); guardar('silos', lz, casillas=ED['silos']['w'], puerta=ED['silos']['puerta'])

def cooperativa():
    """Cooperativa de Granos: piedra crema, pizarra gris, letrero grande, estandartes verdes, puerta en arco,
    cajas y macetas (lámina, fila 1)."""
    e = ED['coop']; W = e['w'] * T
    lz = base_casa9(W, H_ED + 6, 10, ALERO + 2, 1901, PIEDRA9, PIZ9, True)
    # hastial frontal de piedra
    cx = W // 2
    for j in range(26):
        ww = int(32 - j * 1.2)
        if ww <= 1: break
        for x in range(cx - ww, cx + ww): lz.p(x, ALERO - j, PIEDRA9[3] if (x + j) % 9 else PIEDRA9[2])
        lz.p(cx - ww - 1, ALERO - j, O); lz.p(cx + ww, ALERO - j, O)
    ic_espiga(lz, cx - 6, ALERO - 18, ORO[1]); ic_espiga(lz, cx - 4, ALERO - 17, ORO[2])
    pxp = e['puerta'] * T + 1
    puerta(lz, pxp, H_ED + 6 - 38, 18, 33, True, MAD)
    esc = letrero9(lz, 0, ALERO + 6, 70, 14, 'Cooperativa', lambda l, x, y: ic_espiga(l, x, y), centro=W // 2)
    for xx in (6, W - 24):
        b = estandarte_verde(36); lz.pegar(b, xx, ALERO + 22)
    lz.pegar(cajas(), 1, H_ED + 6 - 22); macizo(lz, W - 22, H_ED + 6 - 13, 18)
    lz.contorno(); return lz, esc
lz, esc = cooperativa(); guardar('coop', lz, esc, casillas=ED['coop']['w'], puerta=ED['coop']['puerta'])

def molino():
    """Molino de viento: torre de piedra con caperuza de pizarra, aspas de listones y casa del molinero."""
    e = ED['molino']; W = e['w'] * T; H = 176
    lz = L(W, H)
    # casa baja a la derecha
    casa = base_casa9(70, 80, 6, 34, 1951, PIEDRA9, TEJA9)
    ventana9(casa, 34, 44); lz.pegar(casa, W - 72, H - 80)
    # torre troncocónica
    cx = 54; base_w, top_w, y_top = 40, 28, 40
    for y in range(y_top, H - 2):
        t = (y - y_top) / (H - 2 - y_top); ww = int(top_w / 2 + (base_w - top_w) / 2 * t)
        for x in range(cx - ww, cx + ww):
            u = (x - (cx - ww)) / (2 * ww)
            k = 4 if u < 0.2 else 3 if u < 0.55 else 2 if u < 0.85 else 1
            c = PIEDRA9[k]
            if (y // 6 + (x // 9)) % 2 == 0 and (x % 9 == 0): c = PIEDRA9[1]
            if y % 6 == 0: c = osc2(c, 0.85)
            lz.p(x, y, c)
        lz.p(cx - ww - 1, y, O); lz.p(cx + ww, y, O)
    for j in range(22):                                                       # caperuza
        ww = int(top_w / 2 + 3 - j * 0.75)
        for x in range(cx - ww, cx + ww): lz.p(x, y_top - j + 4, PIZ9[3] if x < cx else PIZ9[2])
    lz.r(cx - 2, y_top - 21, 4, 4, ORO[2])
    puerta(lz, cx - 9, H - 33, 18, 31, True, MAD)
    ventana9(lz, cx - 7, y_top + 40, False)
    # aspas en aspa (X) delante de la torre
    hx, hy = cx, y_top + 12
    for ang in (45, 135, 225, 315):
        a = math.radians(ang)
        ex, ey = hx + math.cos(a) * 46, hy + math.sin(a) * 46
        linea(lz, hx, hy, ex, ey, MAD[1], 3)
        px_, py_ = -math.sin(a), math.cos(a)
        for k in range(10, 46, 4):
            bx, by = hx + math.cos(a) * k, hy + math.sin(a) * k
            linea(lz, bx, by, bx + px_ * 9, by + py_ * 9, MAD[3], 1)
        for k2 in (3, 6, 9):
            linea(lz, hx + math.cos(a) * 10 + px_ * k2, hy + math.sin(a) * 10 + py_ * k2, ex + px_ * k2, ey + py_ * k2, (236, 226, 200) if k2 != 9 else MAD[2], 1)
    disco(lz, hx, hy, 4, [HIERRO[0], HIERRO[1], HIERRO[2], HIERRO[3], HIERRO[4]])
    esc = letrero9(lz, 0, H - 58, 50, 13, 'Molino', ic_engranaje, centro=W - 36)
    lz.pegar(sacos(), 2, H - 26)
    lz.contorno(); return lz, esc
lz, esc = molino(); guardar('molino', lz, esc, casillas=ED['molino']['w'], puerta=ED['molino']['puerta'])

def estacion():
    e = ED['estacion']; W = e['w'] * T
    lz = base_casa9(W, H_ED, 10, ALERO, 1991, PIEDRA9, PIZ9, True)
    puerta_tablas(lz, e['puerta'] * T + 1, H_ED - 35, 18, 30)
    ventana9(lz, 4 * T + 3, ALERO + 16, False)
    esc = letrero9(lz, 0, ALERO + 1, 60, 13, 'Distrito 9', ic_tren, centro=W // 2)
    for j in range(-5, 6):
        for i in range(-5, 6):
            d = math.hypot(i, j)
            if d <= 5: lz.p(W - 12 + i, ALERO + 22 + j, O if d > 4 else (240, 232, 210))
    lz.vl(W - 12, ALERO + 19, 3, O); lz.hl(W - 12, ALERO + 22, 3, O)
    lz.contorno(); return lz, esc
lz, esc = estacion(); guardar('estacion', lz, esc, casillas=ED['estacion']['w'], puerta=ED['estacion']['puerta'])

def puesto(k):
    """Puesto del Mercado de Semillas (4 casillas): armazón de madera, toldo a rayas verde y blanco,
    farol, cajas de grano y semillas en el mostrador. Hueco detrás para quien vende."""
    W, H = 4 * T, 80; lz = L(W, H)
    for x in (2, W - 6): lz.r(x, 14, 4, H - 14, MAD[3]); lz.vl(x, 14, H - 14, MAD[4]); lz.vl(x + 3, 14, H - 14, MAD[1])
    lz.r(0, 2, W, 4, MAD[2]); lz.hl(0, 2, W, MAD[4])
    toldo_rayas(lz, 0, 6, W, 14, VERDE_B[2], (242, 240, 228))
    for x in range(0, W, 6):
        c = VERDE_B[2] if (x // 6) % 2 == 0 else (242, 240, 228)
        lz.r(x + 1, 21, 4, 2, osc2(c, 0.9)); lz.p(x + 2, 23, osc2(c, 0.8)); lz.p(x + 3, 23, osc2(c, 0.8))
    farol_pared(lz, W // 2 - 8, 25) if k == 0 else farol_pared(lz, 10, 25)
    for xx in (14, W - 24): ic_espiga(lz, xx, 30, TRIGO[2])
    my = H - 30
    lz.r(2, my + 10, W - 4, H - my - 11, MAD[3]); lz.hl(2, my + 10, W - 4, MAD[5])
    for y in range(my + 14, H - 2, 4): lz.hl(2, y, W - 4, MAD[2])
    GR = [[TRIGO[1], TRIGO[2], TRIGO[3], TRIGO[4], TRIGO[5]], [(120, 60, 30), (170, 90, 40), (200, 120, 60), (220, 150, 80), (236, 180, 110)],
          [(60, 80, 40), (90, 120, 50), (120, 150, 60), (150, 176, 80), (190, 200, 110)], [(200, 190, 170), (220, 210, 190), (236, 228, 210), (246, 240, 226), (255, 252, 240)]]
    for i, xx in enumerate(range(5, W - 10, 12)):
        lz.r(xx, my + 3, 11, 7, MAD[2]); lz.hl(xx, my + 3, 11, MAD[4])
        gr = GR[(i + k) % 4]
        for (dx, rr) in [(3, 2.6), (7, 2.8)]: disco(lz, xx + dx, my + 3, rr, gr)
    lz.hl(0, H - 1, W, O)
    lz.contorno(); return lz
for k in range(2): guardar(f'puesto{k}', puesto(k))

def ayuntamiento():
    """Salón Cívico: piedra clara, frontón con la espiga dorada, columnas, letrero, estandartes verdes,
    ventanas en arco encendidas, puerta doble en arco, escalinata y flores (lámina, fila 3)."""
    e = ED['ayto']; W = e['w'] * T; H = 150
    lz = L(W, H); cx = W // 2
    al = 70
    sill = [(84, 76, 70), (146, 138, 126), (190, 182, 168), (212, 206, 192), (228, 224, 212), (244, 242, 234)]
    for y in range(al - 6, H):
        f = (y - al) // 7; off = (f % 2) * 8
        for x in range(1, W - 1):
            ii, jj = (x + off) % 16, (y - al + 70) % 7
            lz.p(x, y, sill[1] if (ii == 15 or jj == 6) else sill[4] if jj == 0 else sill[3])
    lz.vl(0, al - 6, H - al + 6, O); lz.vl(W - 1, al - 6, H - al + 6, O)
    # cornisa y frontón triangular
    lz.r(0, al - 10, W, 6, sill[4]); lz.hl(0, al - 10, W, sill[5]); lz.hl(0, al - 5, W, sill[1]); lz.hl(0, al - 11, W, O)
    for j in range(44):
        ww = int(W / 2 - 4 - j * 2.1)
        if ww <= 2: break
        for x in range(cx - ww, cx + ww): lz.p(x, al - 11 - j, sill[3] if (x + j) % 11 else sill[2])
        lz.p(cx - ww - 1, al - 11 - j, sill[5]); lz.p(cx - ww - 2, al - 11 - j, O); lz.p(cx + ww, al - 11 - j, sill[1]); lz.p(cx + ww + 1, al - 11 - j, O)
    # espiga dorada en el tímpano
    for k in range(2): ic_espiga(lz, cx - 7 + k * 3, al - 32, ORO[2])
    lz.r(cx - 12, al - 20, 24, 2, ORO[1])
    # letrero
    esc = letrero9(lz, 0, al + 2, 90, 15, 'Salón Cívico', None, centro=cx)
    # columnas
    for xx in (cx - 46, cx - 30, cx + 22, cx + 38):
        lz.r(xx - 1, al + 20, 10, H - al - 30, O); lz.r(xx, al + 20, 8, H - al - 30, sill[4]); lz.vl(xx, al + 20, H - al - 30, sill[5]); lz.vl(xx + 6, al + 20, H - al - 30, sill[2])
        lz.r(xx - 2, al + 18, 12, 3, sill[5]); lz.r(xx - 2, H - 12, 12, 3, sill[3])
    # puerta doble en arco
    dw, dh = 40, 48; dx0 = cx - dw // 2
    puerta(lz, dx0, H - dh - 8, dw, dh, True, MAD)
    lz.vl(cx, H - dh - 8 + 20, dh - 20, O)
    # ventanas en arco encendidas y estandartes
    for wx in (14, W - 38):
        lz.r(wx - 1, al + 24, 26, 40, O)
        for y in range(al + 25, al + 63):
            for x in range(wx, wx + 24):
                d = math.hypot(x - wx - 11.5, y - (al + 37))
                if y < al + 37 and d > 12: continue
                lz.p(x, y, MAD[3] if (x in (wx, wx + 23) or y == al + 62 or (y < al + 37 and d > 10.5)) else LUZ[3] if y < al + 44 else LUZ[2])
        lz.vl(wx + 11, al + 27, 35, MAD[2]); lz.hl(wx + 1, al + 46, 22, MAD[2])
        lz.luces.append((wx + 12, al + 42, 26))
        b = estandarte_verde(46); lz.pegar(b, wx + 26 if wx < cx else wx - 20, al + 22)
    # escalinata y flores
    for k in range(4):
        ww = 64 + k * 10; yy = H - 9 + k * 2
        lz.r(cx - ww // 2, yy, ww, 2, sill[4] if k % 2 == 0 else sill[3]); lz.hl(cx - ww // 2, yy, ww, sill[5] if k % 2 == 0 else sill[2])
    for xx in (4, W - 40):
        lz.r(xx, H - 18, 36, 9, MAD[3]); lz.hl(xx, H - 18, 36, MAD[5]); lz.hl(xx, H - 10, 36, MAD[1]); macizo(lz, xx, H - 26, 36)
    lz.contorno(); return lz, esc
lz, esc = ayuntamiento(); guardar('ayto', lz, esc, casillas=ED['ayto']['w'])
print('edificios', len(man))

#### INTERIORES
# =================================================================================================
# INTERIORES (filas 2 y 3)
# =================================================================================================
def pared9(tipo, sem):
    W, H = 60, 60; lz = L(W, H, envolver=True); r = np.random.default_rng(sem)
    if tipo == 'tablas':                                                      # tablas horizontales cálidas con postes
        for y in range(H):
            k = y % 6
            for x in range(W): lz.p(x, y, MAD[1] if k == 5 else MAD[4] if k == 0 else MAD[3] if (y // 6) % 2 else MAD[2])
        for _ in range(10): lz.p(int(r.integers(W)), int(r.integers(H)), MAD[0])
        for xx in (0, 30): lz.r(xx, 0, 5, H, MAD[1]); lz.vl(xx + 1, 0, H, MAD[3])
        lz.r(0, 4, W, 5, MAD[1]); lz.hl(0, 4, W, MAD[3])
    elif tipo == 'piedra':
        mamposteria(lz, 0, 0, W, H, [(60, 56, 54), (96, 92, 88), (126, 120, 114), (148, 142, 134), (170, 164, 154), (196, 190, 180)], sem)
        lz.r(0, 4, W, 5, MAD[1]); lz.hl(0, 4, W, MAD[3]); lz.r(28, 9, 5, H, MAD[2]); lz.vl(28, 9, H, MAD[4])
    else:   # salón: revoque crema arriba, zócalo de madera abajo, pilastras
        lz.r(0, 0, W, H, CREMA[3])
        for _ in range(260): lz.r(int(r.integers(W)), int(r.integers(H)), int(r.integers(1, 3)), 1, CREMA[2] if r.random() < 0.7 else CREMA[4])
        tablas(lz, 0, H - 20, W, 19, MAD); lz.hl(0, H - 21, W, MAD[5]); lz.hl(0, H - 1, W, O)
        for xx in (0, 30): lz.r(xx, 0, 6, H - 20, CREMA[4]); lz.vl(xx, 0, H - 20, CREMA[5]); lz.vl(xx + 5, 0, H - 20, CREMA[1])
        lz.r(0, 0, W, 5, MAD[2]); lz.hl(0, 4, W, MAD[0])
    lz.sombrear(0, 0, W, 4, 0.75)
    return lz
for t in ('tablas', 'piedra', 'salon'): guardar(f'in_pared_{t}', pared9(t, 41 + len(t)), textura=True)

def lado9(tipo):
    lz = L(8, 20)
    c = MAD if tipo != 'piedra' else [(60, 56, 54), (96, 92, 88), (126, 120, 114), (148, 142, 134), (170, 164, 154), (196, 190, 180)]
    lz.r(0, 0, 8, 20, c[2]); lz.vl(0, 0, 20, O); lz.vl(7, 0, 20, O); lz.vl(1, 0, 20, c[4]); lz.vl(6, 0, 20, c[1])
    for y in (0, 10): lz.hl(1, y, 6, c[1])
    return lz
for t in ('tablas', 'piedra', 'salon'): guardar(f'in_lado_{t}', lado9(t), textura=True)

def suelo9(tipo, lado=64):
    lz = L(lado, lado, envolver=True); r = np.random.default_rng(len(tipo) * 19)
    if tipo == 'tablas':
        for n, y in enumerate(range(0, lado, 6)):
            x = -(n * 23) % 32
            while x < lado + 32:
                ww = int(r.integers(20, 34)); b = int(r.integers(2, 5))
                lz.r(x, y, ww, 6, MAD[b]); lz.hl(x, y, ww, MAD[min(5, b + 1)]); lz.hl(x, y + 5, ww, MAD[1]); lz.vl(x, y, 6, MAD[1])
                lz.p(x + 2, y + 2, MAD[1]); lz.p(x + ww - 3, y + 2, MAD[1])
                x += ww
    elif tipo == 'losas':
        LO = [(96, 90, 84), (140, 132, 122), (170, 162, 150), (186, 178, 166), (202, 194, 182), (220, 214, 202)]
        for n, y in enumerate(range(0, lado, 8)):
            x = -(n % 2) * 8
            while x < lado + 16:
                b = int(r.choice([2, 3, 3, 4]))
                lz.r(x, y, 16, 8, LO[b]); lz.hl(x, y, 16, LO[min(5, b + 1)]); lz.hl(x, y + 7, 16, LO[1]); lz.vl(x, y, 8, LO[1])
                x += 16
        for _ in range(30): lz.p(int(r.integers(lado)), int(r.integers(lado)), HARINA[3])
    else:   # paja
        lz.r(0, 0, lado, lado, PAJA[2])
        for _ in range(900): lz.p(int(r.integers(lado)), int(r.integers(lado)), PAJA[int(r.integers(1, 4))])
        for _ in range(240):
            x, y = int(r.integers(lado)), int(r.integers(lado)); l = int(r.integers(3, 7)); d = int(r.choice([-1, 1]))
            for k in range(l): lz.p(x + k, y + (k * d) // 3, TRIGO[int(r.integers(2, 5))])
    return lz
for t in ('tablas', 'losas', 'paja'): guardar(f'in_suelo_{t}', suelo9(t), textura=True)

def ventana_in(arco=False):
    lz = L(30, 30 if arco else 28)
    if not arco:                                                              # ventana con cortinas
        lz.r(4, 1, 22, 21, O); lz.r(5, 2, 20, 19, MAD[3]); lz.hl(5, 2, 20, MAD[5])
        for (px_, py_) in [(6, 3), (16, 3), (6, 12), (16, 12)]:
            for j in range(8): lz.hl(px_, py_ + j, 8, (150, 200, 230) if j < 3 else (176, 214, 236) if j < 5 else (110, 166, 90))
            lz.p(px_ + 1, py_ + 1, (246, 250, 252))
        for xx in (2, 22):                                                     # cortinas
            for y in range(0, 22): lz.hl(xx, y, 6, (196, 186, 150) if (y + xx) % 4 else (176, 166, 130))
        lz.r(0, 0, 30, 2, MAD[2])
        lz.r(2, 22, 26, 3, CREMA[4]); lz.hl(2, 24, 26, O)
        disco(lz, 15, 20, 3, HOJA); lz.p(15, 18, (240, 196, 60))
    else:
        cx = 15
        for y in range(0, 30):
            for x in range(3, 27):
                d = math.hypot(x - cx + 0.5, y - 12)
                if y < 12 and d > 12: continue
                fr = (y < 12 and d > 10.5) or x in (3, 4, 25, 26) or y >= 28
                lz.p(x, y, O if (fr and (x in (3, 26) or y == 29 or d > 11.5)) else MAD[3] if fr else ((150, 200, 230) if y < 14 else (176, 214, 236)))
        lz.vl(cx, 2, 26, MAD[2]); lz.hl(5, 16, 20, MAD[2])
    return lz
guardar('in_ventana', ventana_in()); guardar('in_ventana_arco', ventana_in(True))

def cama_cuadros():
    lz = L(22, 42)
    lz.r(1, 0, 20, 8, MAD[2]); lz.hl(1, 0, 20, MAD[4]); lz.r(1, 0, 3, 41, MAD[2]); lz.r(18, 0, 3, 41, MAD[1])
    lz.r(4, 4, 14, 8, (246, 244, 236)); lz.hl(4, 4, 14, (255, 255, 252)); lz.hl(4, 11, 14, (200, 198, 190))
    for y in range(12, 38):
        for x in range(3, 19):
            a = (x // 3 + y // 3) % 2; b = (x // 3) % 2
            lz.p(x, y, VERDE_B[3] if a and b else VERDE_B[2] if a or b else (226, 230, 214))
    lz.hl(3, 12, 16, (246, 244, 236))
    lz.r(1, 36, 20, 5, MAD[3]); lz.hl(1, 36, 20, MAD[5])
    lz.contorno(); return lz
guardar('in_cama', cama_cuadros())

def estufa():
    """Estufa de hierro con el fuego encendido y el tubo subiendo (casa, fila 3)."""
    lz = L(26, 60)
    lz.r(11, 0, 5, 30, HIERRO[2]); lz.vl(11, 0, 30, HIERRO[3])
    lz.r(2, 28, 22, 26, HIERRO[1]); lz.hl(2, 28, 22, HIERRO[3]); lz.r(1, 27, 24, 3, HIERRO[2])
    lz.r(6, 34, 14, 12, O)
    for y in range(35, 45):
        for x in range(7, 19): lz.p(x, y, LUZ[4] if y > 41 and 9 < x < 16 else LUZ[3] if (x + y) % 3 else LUZ[2])
    for x in range(7, 19, 3): lz.vl(x, 35, 10, HIERRO[2])
    for x in (3, 20): lz.r(x, 54, 3, 5, HIERRO[1])
    lz.luces.append((13, 40, 34))
    lz.contorno(); return lz
guardar('in_estufa', estufa())

def mesa(carga='taza', ancho=40):
    lz = L(ancho, 24)
    lz.r(1, 8, ancho - 2, 4, MAD[3]); lz.hl(1, 8, ancho - 2, MAD[5]); lz.hl(1, 11, ancho - 2, MAD[1])
    for x in (2, ancho - 4): lz.r(x, 12, 2, 11, MAD[2])
    if carga == 'taza':
        lz.r(6, 3, 10, 5, (236, 230, 214)); lz.hl(6, 3, 10, (250, 246, 236)); lz.vl(11, 3, 5, (180, 160, 130))
        lz.r(22, 3, 5, 5, (220, 220, 216)); lz.p(27, 4, (220, 220, 216)); lz.hl(22, 3, 5, (120, 80, 50))
    elif carga == 'libro':
        lz.r(6, 2, 16, 6, (240, 234, 214)); lz.vl(14, 2, 6, (180, 170, 150)); lz.r(26, 4, 6, 4, (110, 60, 40))
    elif carga == 'pan':
        for xx in range(4, ancho - 8, 9): lz.r(xx, 3, 8, 5, PAN[3]); lz.hl(xx, 3, 8, PAN[4]); lz.hl(xx + 1, 7, 6, PAN[1])
    lz.contorno(); return lz
guardar('in_mesa', mesa()); guardar('in_mesa_libro', mesa('libro')); guardar('in_mesa_pan', mesa('pan', 44))

def silla():
    lz = L(14, 30)
    lz.r(2, 0, 3, 26, MAD[2]); lz.r(9, 0, 3, 26, MAD[2])
    for y in (4, 10): lz.r(2, y, 10, 2, MAD[3])
    lz.r(1, 16, 12, 4, MAD[3]); lz.hl(1, 16, 12, MAD[5])
    for x in (2, 10): lz.r(x, 20, 2, 9, MAD[1])
    lz.contorno(); return lz
guardar('in_silla', silla())

def alfombra(ancho, alto, fondo, borde):
    lz = L(ancho, alto)
    lz.r(0, 0, ancho, alto, borde[1]); lz.r(2, 2, ancho - 4, alto - 4, fondo[2]); lz.r(4, 4, ancho - 8, alto - 8, fondo[1]); lz.r(5, 5, ancho - 10, alto - 10, fondo[2])
    for x in range(3, ancho - 3, 3): lz.p(x, 1, borde[2]); lz.p(x, alto - 2, borde[2])
    for i in range(6, ancho - 6, 6):
        for j in range(6, alto - 6, 6): lz.p(i, j, borde[2])
    return lz
guardar('in_alfombra', alfombra(50, 30, [(110, 34, 30), (150, 50, 40), (176, 68, 50)], ORO))
guardar('in_alfombra_verde', alfombra(30, 60, VERDE_B, ORO))

def estante(contenido, ancho=40, alto=40):
    lz = L(ancho, alto); r = np.random.default_rng(ancho + alto + len(contenido))
    lz.r(0, 0, ancho, alto, MAD[1]); lz.r(1, 1, ancho - 2, alto - 2, MAD[2]); lz.vl(1, 1, alto - 2, MAD[4])
    for y in range(3, alto - 4, 11):
        lz.r(2, y, ancho - 4, 9, (60, 40, 28)); lz.hl(1, y + 9, ancho - 2, MAD[4])
        x = 3
        while x < ancho - 5:
            if contenido == 'semillas':                                       # sobres y tarros de semillas
                c = [(236, 220, 170), (214, 200, 150), (226, 210, 180)][x % 3]
                lz.r(x, y + 2, 6, 7, c); lz.hl(x, y + 2, 6, (250, 240, 210)); lz.r(x + 2, y + 4, 2, 3, [TRIGO[2], (90, 140, 60), (170, 90, 50)][x % 3]); x += 7
            elif contenido == 'tarros':
                lz.r(x, y + 2, 5, 7, (200, 214, 214)); lz.r(x + 1, y + 4, 3, 4, [TRIGO[3], (200, 120, 60), (230, 220, 190)][x % 3]); lz.hl(x, y + 1, 5, MAD[3]); x += 6
            elif contenido == 'pan':
                if r.random() < 0.5: lz.r(x, y + 4, 9, 5, PAN[3]); lz.hl(x, y + 4, 9, PAN[4]); lz.hl(x + 1, y + 8, 7, PAN[1]); x += 10
                else: disco(lz, x + 3, y + 6, 3, PAN); x += 7
            else:   # libros y legajos
                c = [(150, 50, 50), (60, 90, 140), (90, 130, 70), (200, 160, 70), (120, 70, 110)][int(r.integers(5))]
                hh = int(r.integers(5, 8)); lz.r(x, y + 9 - hh, 2, hh, c); x += 2
    lz.contorno(); return lz
guardar('in_estante_semillas', estante('semillas', 40, 40)); guardar('in_estante_tarros', estante('tarros', 40, 40))
guardar('in_estante_pan', estante('pan', 40, 40)); guardar('in_estanteria', estante('libros', 22, 38))

def mostrador(ancho=80, carga=None):
    lz = L(ancho, 32)
    lz.r(0, 10, ancho, 22, O); lz.r(1, 11, ancho - 2, 20, MAD[3]); lz.r(1, 11, ancho - 2, 4, MAD[4]); lz.hl(1, 11, ancho - 2, MAD[5])
    for x in range(6, ancho - 4, 16): lz.r(x, 17, 12, 11, MAD[2]); lz.hl(x, 17, 12, MAD[1]); lz.vl(x + 11, 17, 11, MAD[4])
    if carga == 'pan':
        for xx in range(4, ancho - 10, 12): lz.r(xx, 5, 10, 6, PAN[3]); lz.hl(xx, 5, 10, PAN[4]); lz.hl(xx + 1, 10, 8, PAN[1])
        disco(lz, ancho - 8, 6, 4, [(200, 200, 196), (220, 220, 216), (236, 236, 232), (246, 246, 242), (255, 255, 252)])
    elif carga == 'semillas':
        for (xx, c) in [(4, TRIGO), (18, [(120, 60, 30), (170, 90, 40), (200, 120, 60), (220, 150, 80), (236, 180, 110)]), (32, [(60, 80, 40), (90, 120, 50), (120, 150, 60), (150, 176, 80), (190, 200, 110)])]:
            lz.r(xx, 4, 12, 7, MAD[2]); lz.hl(xx, 4, 12, MAD[4]); disco(lz, xx + 6, 4, 4, c)
        lz.pegar(balanza(18), ancho - 24, 0) if ancho > 60 else None
    return lz

def balanza(ancho=30):
    """Balanza dorada de dos platillos (cooperativa, fila 3)."""
    lz = L(ancho, 28)
    cx = ancho // 2
    lz.r(cx - 1, 6, 3, 18, ORO[1]); lz.vl(cx - 1, 6, 18, ORO[3]); lz.r(cx - 5, 23, 11, 4, ORO[1]); lz.hl(cx - 5, 23, 11, ORO[3])
    lz.r(2, 6, ancho - 4, 2, ORO[2])
    for px_ in (4, ancho - 5):
        linea(lz, px_, 8, px_ - 3, 15, ORO[1], 1); linea(lz, px_, 8, px_ + 3, 15, ORO[1], 1)
        lz.r(px_ - 5, 15, 11, 2, ORO[2]); lz.hl(px_ - 5, 15, 11, ORO[3])
    disco(lz, 4, 13, 2.4, [TRIGO[1], TRIGO[2], TRIGO[3], TRIGO[4], TRIGO[5]])
    lz.r(cx - 1, 2, 3, 4, ORO[2])
    lz.contorno(); return lz
guardar('in_mostrador', mostrador()); guardar('in_mostrador_pan', mostrador(80, 'pan')); guardar('in_mostrador_semillas', mostrador(80, 'semillas'))
guardar('in_balanza', balanza())

def bascula():
    """Báscula de plataforma de la cooperativa: platillo de hierro, columna y esfera."""
    lz = L(30, 40)
    lz.r(2, 30, 26, 8, HIERRO[2]); lz.hl(2, 30, 26, HIERRO[4]); lz.hl(2, 37, 26, HIERRO[0])
    lz.r(20, 6, 5, 25, HIERRO[2]); lz.vl(20, 6, 25, HIERRO[3])
    for j in range(-6, 7):
        for i in range(-6, 7):
            d = math.hypot(i, j)
            if d <= 6.5: lz.p(22 + i, 6 + j, O if d > 5.6 else (240, 236, 222))
    linea(lz, 22, 6, 25, 3, (180, 40, 40), 1)
    lz.pegar(saco(), 4, 14)
    lz.contorno(); return lz
guardar('in_bascula', bascula())

def escritorio():
    lz = L(60, 30)
    lz.r(0, 8, 60, 22, O); lz.r(1, 9, 58, 20, MAD[2]); lz.r(1, 9, 58, 4, MAD[4]); lz.hl(1, 9, 58, MAD[5])
    for x in (4, 40): lz.r(x, 15, 16, 12, MAD[3]); lz.hl(x, 15, 16, MAD[1]); lz.r(x + 7, 20, 2, 2, ORO[2])
    lz.r(8, 2, 12, 7, (140, 50, 50)); lz.r(24, 4, 12, 5, (246, 240, 224)); lz.hl(25, 6, 10, (150, 140, 130))
    lz.r(44, 1, 8, 8, (200, 214, 214)); lz.r(45, 4, 6, 5, TRIGO[3])
    return lz
guardar('in_escritorio', escritorio())

def bancos(ancho=60):
    """Banco largo de madera del Salón Cívico (respaldo hacia el jugador)."""
    lz = L(ancho, 24)
    lz.r(0, 2, ancho, 5, MAD[3]); lz.hl(0, 2, ancho, MAD[5]); lz.hl(0, 6, ancho, MAD[1])
    lz.r(0, 10, ancho, 5, MAD[2]); lz.hl(0, 10, ancho, MAD[4])
    for x in (2, ancho // 2 - 1, ancho - 4): lz.r(x, 7, 2, 16, MAD[1])
    lz.contorno(); return lz
guardar('in_bancos', bancos())

def planta(alto=26):
    lz = L(18, alto); r = np.random.default_rng(alto)
    lz.r(4, alto - 9, 10, 8, (170, 92, 60)); lz.hl(4, alto - 9, 10, (206, 128, 84)); lz.hl(5, alto - 2, 8, (120, 64, 40))
    for _ in range(9): disco(lz, r.uniform(4, 14), r.uniform(4, alto - 11), r.uniform(2.6, 4.2), HOJA)
    lz.contorno(); return lz
guardar('in_planta', planta())

def cesta_trigo():
    lz = L(20, 34); r = np.random.default_rng(3)
    for i in range(12):
        x = 4 + i; linea(lz, x, 22, x + (i - 6) // 2, 6, TRIGO[2] if i % 2 else TRIGO[1], 1)
    for _ in range(18):
        x, y = int(r.uniform(2, 18)), int(r.uniform(1, 10)); lz.r(x, y, 2, 3, TRIGO[int(r.integers(3, 6))])
    lz.r(3, 22, 14, 11, MAD[3]); lz.hl(3, 22, 14, MAD[5])
    for y in range(24, 33, 3): lz.hl(3, y, 14, MAD[2])
    lz.contorno(); return lz
guardar('in_cesta_trigo', cesta_trigo())

def farol_in():
    lz = L(14, 14); farol_pared(lz, 0, 1); return lz
guardar('in_farol', farol_in())

def lampara():
    lz = L(20, 22)
    lz.vl(10, 0, 8, HIERRO[1]); lz.hl(4, 8, 13, HIERRO[2])
    for x in (4, 10, 16):
        lz.r(x - 2, 9, 5, 6, O); lz.r(x - 1, 10, 3, 4, LUZ[3]); lz.p(x - 1, 10, LUZ[4])
    lz.luces.append((10, 12, 34))
    return lz
guardar('in_lampara', lampara())

def cuadro_espigas():
    lz = L(30, 26)
    lz.r(0, 0, 30, 26, MAD[2]); lz.r(2, 2, 26, 22, (236, 226, 200))
    for k in range(3): ic_espiga(lz, 4 + k * 7, 6, TRIGO[1])
    return lz
guardar('in_cuadro', cuadro_espigas())

guardar('in_sacos', sacos()); guardar('in_barril', barril()); guardar('in_cajas', cajas()); guardar('in_heno', heno(40))

def barril_harina():
    lz = L(20, 26)
    for y in range(4, 25):
        ww = 8 + (1 if 6 < y < 22 else 0)
        for x in range(10 - ww, 10 + ww): lz.p(x, y, MAD[4] if x < 7 else MAD[3] if x < 14 else MAD[2])
    for y in (8, 20): lz.hl(1, y, 18, HIERRO[2])
    for y in range(0, 6):
        ww = 8 - abs(y - 4)
        lz.hl(10 - ww, y + 1, ww * 2, HARINA[3] if y < 3 else HARINA[2])
    lz.contorno(); return lz
guardar('in_barril_harina', barril_harina())
def saco_harina():
    s = saco(False, [HARINA[3], HARINA[2], HARINA[1]])
    return s
guardar('in_saco_harina', saco_harina())

def muela():
    """Muela del molino: piedra redonda grande sobre su base, tolva de madera encima y la harina cayendo."""
    lz = L(64, 60)
    lz.r(4, 40, 56, 16, (120, 114, 108)); lz.hl(4, 40, 56, (160, 154, 146)); lz.hl(4, 55, 56, O)
    for y in range(22, 44):
        for x in range(6, 58):
            d = ((x - 32) / 26) ** 2 + ((y - 33) / 11) ** 2
            if d > 1: continue
            c = (196, 190, 180) if d < 0.18 else (170, 164, 154) if d < 0.5 else (146, 140, 132) if y < 33 else (120, 114, 108)
            if abs(math.atan2(y - 33, (x - 32) / 2.4) * 4 / math.pi % 1) < 0.08: c = (100, 96, 92)
            lz.p(x, y, c)
    disco(lz, 32, 31, 3, [(70, 66, 64), (90, 86, 82), (110, 106, 100), (130, 126, 120), (150, 146, 140)])
    lz.r(24, 2, 16, 14, MAD[3]); lz.hl(24, 2, 16, MAD[5]); linea(lz, 24, 15, 30, 21, MAD[2], 2); linea(lz, 40, 15, 34, 21, MAD[2], 2)
    for x in range(26, 38, 3): lz.p(x, 3, TRIGO[4])
    for (x, y) in [(10, 44), (52, 46), (16, 47)]: disco(lz, x, y, 3, HARINA)
    lz.contorno(); return lz
guardar('in_muela', muela())

def engranaje_grande():
    lz = L(40, 40)
    cx = cy = 20
    for a in range(0, 360, 30):
        x = cx + round(16 * math.cos(math.radians(a))); y = cy + round(16 * math.sin(math.radians(a)))
        lz.r(x - 2, y - 2, 5, 5, MAD[2])
    for y in range(40):
        for x in range(40):
            d = math.hypot(x - cx, y - cy)
            if d <= 15: lz.p(x, y, MAD[3] if d > 12 else (0, 0, 0) if d > 10.5 else MAD[2] if d > 4 else HIERRO[2])
    for a in range(0, 360, 60): linea(lz, cx, cy, cx + 10 * math.cos(math.radians(a)), cy + 10 * math.sin(math.radians(a)), MAD[3], 2)
    lz.a[(lz.a[:, :, 0] == 0) & (lz.a[:, :, 1] == 0) & (lz.a[:, :, 2] == 0)] = 0
    lz.contorno(); return lz
guardar('in_engranaje', engranaje_grande())

guardar('in_trilladora', trilladora(56))
def monton_grano(ancho=40):
    lz = L(ancho, 20)
    for y in range(4, 19):
        ww = int((ancho / 2 - 2) * min(1, (y - 2) / 12))
        for x in range(ancho // 2 - ww, ancho // 2 + ww):
            lz.p(x, y, TRIGO[4] if y < 8 else TRIGO[3] if (x + y) % 3 else TRIGO[2])
    lz.contorno(); return lz
guardar('in_grano', monton_grano())

def horca():
    lz = L(12, 40)
    linea(lz, 6, 38, 6, 8, MAD[3], 2); lz.r(2, 6, 9, 2, HIERRO[3])
    for x in (2, 5, 8, 10): lz.vl(x, 0, 6, HIERRO[3])
    lz.contorno(); return lz
guardar('in_horca', horca())

def trigo_vineta():
    """Mata de trigo alta para la viñeta de la siega (fila 2)."""
    lz = L(50, 44); r = np.random.default_rng(5)
    for x in range(1, 49, 2):
        h = int(r.integers(26, 40))
        linea(lz, x, 43, x + int(r.integers(-1, 2)), 43 - h, TRIGO[1] if x % 4 else TRIGO[2], 1)
        lz.r(x - 1 + (x % 3 == 0), 43 - h - 5, 2, 6, TRIGO[int(r.integers(3, 6))])
    lz.contorno(); return lz
guardar('in_trigo', trigo_vineta())
print('interiores', len(man))

# =================================================================================================
# FILA 4: capas de las viñetas de trabajo a la resolución del A1 (48x64)
# =================================================================================================
def capa_hoz(k):
    lz = L(48, 64)
    # mango corto en la mano y la hoja curva que barre de arriba abajo
    ang0 = [-40, -10, 40, 10][k]
    hx, hy = 30, 42
    a = math.radians(ang0)
    ex, ey = hx + math.cos(a) * 6, hy + math.sin(a) * 6
    linea(lz, hx, hy, ex, ey, MAD[3], 2)
    for t in range(0, 140, 8):
        b = a - math.radians(90) + math.radians(t)
        x = ex + math.cos(a) * 6 + math.cos(b) * 7; y = ey + math.sin(a) * 6 + math.sin(b) * 7
        lz.r(round(x), round(y), 2, 2, HIERRO[4] if t < 70 else HIERRO[3])
    if k in (2, 3):
        for (x, y) in [(42, 50), (44, 44), (40, 56), (46, 52)]: lz.r(x, y, 2, 3, TRIGO[4]); lz.p(x, y + 3, TRIGO[2])
    return lz
for k in range(4): guardar1(f'acc_hoz{k}', capa_hoz(k))

def capa_horca(k):
    lz = L(48, 64)
    punta = [(44, 52), (44, 38), (40, 22), (44, 46)][k]
    linea(lz, 26, 44, punta[0], punta[1], MAD[3], 2)
    ang = math.atan2(punta[1] - 44, punta[0] - 26)
    for d in (-3, -1, 1, 3):
        ox, oy = -math.sin(ang) * d, math.cos(ang) * d
        linea(lz, punta[0] + ox, punta[1] + oy, punta[0] + ox + math.cos(ang) * 5, punta[1] + oy + math.sin(ang) * 5, HIERRO[3], 1)
    if k in (0, 1, 3):
        for (dx, dy) in [(3, -2), (6, 0), (4, 2), (8, -3), (1, 0), (6, -5)]: lz.r(punta[0] + dx - 3, punta[1] + dy - 2, 2, 2, TRIGO[3 if (dx + dy) % 2 else 2])
    if k == 2:
        for (x, y) in [(42, 12), (46, 16), (38, 10), (44, 8), (40, 16)]: lz.r(x, y, 2, 2, TRIGO[3]); lz.p(x + 1, y, TRIGO[4])
    return lz
for k in range(4): guardar1(f'acc_horca{k}', capa_horca(k))

cerrar('d9')
print('d9', len(man))
