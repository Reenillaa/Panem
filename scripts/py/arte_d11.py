"""Arte del Distrito 11 con el aspecto de D11-agricultura.png (lámina del propietario).

Uso: python3 -I scripts/py/d11_plano.py && python3 -I scripts/py/arte_d11.py
Salida: public/arte/d11/*.png + manifiesto.json

Fila 1 (exterior): el suelo entero se pinta de una pieza desde el plano (hierba con flores, caminos de
losetas melocotón, plaza de adoquín rosado, acequias de piedra con agua azul y espuma, ramal seco de
barro agrietado, andén y vía) y se guarda a resolución de arte (1200x880; el juego lo amplía x2).
Encima, piezas sueltas: naranjos cargados (sanos, enfermos, mustios, quemados), seto, vallas, farolas de
farol colgado, flores, cajas, cestas, escalera, compuerta con rueda, edificios de adobe y teja roja,
puestos de toldo a rayas, invernadero, estación.
Filas 2 y 3 (interiores): paredes de adobe con vigas, de tablas y de cristal; suelos de barro, tablas y
ladrillo; muebles. Fila 4: capas de «cosechar» y «girar» para las viñetas de trabajo.
"""
import math, os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import *
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion

salida('d11')
PL = json.load(open('src/game/d11.json'))
PLANO = PL['plano']; GH, GW = len(PLANO), len(PLANO[0])
def at(x, y): return PLANO[y][x] if 0 <= x < GW and 0 <= y < GH else 'T'

# ---------------------------------------------------------------- rampas medidas en D11-agricultura.png
HIERBA = [(40, 62, 26), (66, 98, 32), (96, 130, 38), (126, 156, 44), (156, 178, 52), (186, 198, 66), (214, 214, 96)]
CAMINO = [(112, 78, 60), (168, 120, 92), (196, 148, 116), (212, 164, 130), (226, 180, 144), (240, 200, 164)]
PLAZA = [(118, 86, 76), (174, 134, 114), (204, 160, 136), (216, 172, 146), (228, 186, 158), (242, 206, 180)]
MURO = [(64, 52, 46), (128, 104, 88), (172, 140, 116), (196, 160, 130), (212, 176, 144), (230, 200, 166)]
AGUA = [(20, 58, 82), (34, 92, 122), (50, 124, 154), (66, 144, 168), (116, 186, 198), (214, 240, 240)]
BARRO = [(58, 40, 30), (92, 64, 44), (124, 90, 62), (146, 110, 76), (166, 130, 92)]
HOJA = [(22, 38, 22), (34, 58, 26), (46, 80, 30), (62, 104, 38), (86, 128, 46), (114, 148, 54), (152, 176, 66)]
HOJA_OSC = [(16, 28, 18), (24, 44, 22), (34, 60, 26), (46, 80, 32), (62, 100, 40), (84, 120, 48)]
HOJA_MUS = [(52, 46, 22), (86, 74, 30), (120, 104, 40), (150, 132, 52), (176, 156, 66), (200, 182, 92)]
NARANJA = [(110, 44, 10), (190, 86, 16), (236, 128, 26), (248, 160, 42), (252, 200, 92), (255, 236, 176)]
LIMON = [(110, 92, 10), (186, 160, 24), (226, 204, 40), (244, 228, 76), (252, 244, 150), (255, 252, 210)]
MANZANA = [(90, 20, 20), (160, 34, 34), (204, 52, 46), (230, 90, 70), (250, 170, 150), (255, 220, 210)]
TEJA_R = [(64, 26, 24), (112, 44, 36), (168, 64, 50), (208, 86, 68), (232, 106, 82), (248, 142, 112)]
MAD = [(42, 26, 22), (82, 52, 36), (124, 78, 48), (154, 98, 62), (180, 118, 70), (208, 150, 96)]
ADOBE = [(120, 96, 78), (176, 146, 118), (206, 178, 146), (222, 198, 166), (234, 214, 184), (246, 232, 206)]
BLANCO = [(140, 136, 132), (196, 192, 186), (224, 220, 212), (240, 238, 232), (252, 252, 248)]
VIDRIO = [(52, 84, 88), (86, 130, 132), (130, 176, 170), (176, 212, 200), (220, 240, 230)]
POST = [(26, 44, 30), (42, 72, 46), (60, 98, 62), (82, 124, 78)]
TOLDO_R = (176, 50, 54); TOLDO_C = (240, 220, 182)
FLOR = [(250, 246, 236), (236, 150, 176), (250, 210, 90), (226, 120, 150), (246, 190, 206)]
ROSA = [(150, 56, 84), (206, 92, 128), (236, 140, 170), (250, 194, 212)]
GRIS = [(40, 40, 46), (70, 70, 78), (104, 104, 110), (140, 140, 144), (178, 176, 176), (210, 208, 204)]

def osc2(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3])

# =================================================================================================
# SUELO (fila 1)
# =================================================================================================
T = 20
PW, PH = GW * T, GH * T
S = L(PW, PH)
g = np.random.default_rng(1101)

def celdas(chars):
    m = np.zeros((GH, GW), bool)
    for y in range(GH):
        for x in range(GW):
            if at(x, y) in chars: m[y, x] = True
    return m
def px(m): return np.kron(m, np.ones((T, T), bool))

# tipo de suelo de cada casilla: los objetos toman el del vecindario
OBJ = set('nNflckeBGRAVmZ*Pq')
BASE = {}
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c in OBJ:
            vec = [at(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if c in 'nN*': c = '.'
            elif c in 'GRA': c = 'p' if c != 'A' else ':'
            elif c == 'V': c = ':'
            else: c = max(['.', ':', '='], key=lambda k: vec.count(k) + (0.5 if k == ':' else 0))
        if c == '#': c = ':'
        if c == 'T': c = '.'
        BASE[(x, y)] = c
def base(x, y): return BASE.get((x, y), '.')
def mb(chars):
    m = np.zeros((GH, GW), bool)
    for (x, y), c in BASE.items():
        if c in chars: m[y, x] = True
    return m

# ---------------------------------------------------------------- hierba: manchas suaves, sombra bajo los setos y copas
campo = gaussian_filter(g.random((PH, PW)), 12); campo = (campo - campo.min()) / (campo.max() - campo.min())
fino = g.random((PH, PW))
sombra = np.zeros((GH, GW), float)
for y in range(GH):
    for x in range(GW):
        c = at(x, y); sombra[y, x] = 1.0 if c == 'T' else 0.7 if c in 'nN' else 0
sombra = gaussian_filter(np.kron(sombra, np.ones((T, T))), 7)
idx = np.clip((campo * 2.4 + 2.3 - sombra * 2.0 + (fino - 0.5) * 1.2).round(), 0, 6).astype(int)
for k in range(7): S.a[idx == k] = (*HIERBA[k], 255)
for _ in range(PW * PH // 30):                                  # briznas
    x, y = int(g.integers(PW)), int(g.integers(2, PH))
    k = idx[y, x]
    if k >= 1: S.p(x, y, HIERBA[min(k + 1, 6)]); S.p(x, y - 1, HIERBA[min(k + 2, 6)])
for _ in range(PW * PH // 260):                                 # matojos con tres hojas
    x, y = int(g.integers(PW)), int(g.integers(3, PH))
    k = idx[y, x]
    if k >= 2:
        S.p(x, y, HIERBA[k - 2]); S.p(x - 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x + 1, y - 1, HIERBA[min(k + 1, 6)]); S.p(x, y - 2, HIERBA[min(k + 2, 6)])

def florecilla(x, y, f):
    S.p(x, y, f); S.p(x - 1, y, osc2(f, 0.85)); S.p(x + 1, y, osc2(f, 0.85)); S.p(x, y - 1, f); S.p(x, y + 1, osc2(f, 0.7)); S.p(x, y, (250, 220, 90))
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        n = int(g.integers(4, 8)) if c == ',' else (1 if base(x, y) == '.' and c not in 'T' and g.random() < 0.25 else 0)
        for _ in range(n):
            fx, fy = x * T + int(g.integers(2, T - 2)), y * T + int(g.integers(2, T - 2))
            florecilla(fx, fy, FLOR[int(g.integers(len(FLOR)))])

# naranjas caídas bajo los árboles de los huertos
for y in range(GH):
    for x in range(GW):
        if at(x, y) in 'nN' and g.random() < 0.55:
            for _ in range(int(g.integers(1, 3))):
                fx, fy = x * T + int(g.integers(-6, T + 6)), y * T + int(g.integers(T - 2, T + 8))
                S.r(fx, fy, 3, 3, NARANJA[3]); S.p(fx, fy, NARANJA[5]); S.p(fx + 2, fy + 2, NARANJA[1])

# ---------------------------------------------------------------- caminos de losetas melocotón y plaza de adoquín rosado
def losas_filas(mask, ramp, alto, ancho_min, ancho_max, sem):
    """Losas rectangulares en hileras al tresbolillo, con junta oscura, luz arriba y alguna mancha."""
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    fila = ys // alto
    # límites de losa por fila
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

cam = px(mb(':V')); pla = px(mb('=')); and_ = px(mb('_'))
losas_filas(cam, CAMINO, 8, 9, 16, 3)
losas_filas(pla, PLAZA, 7, 7, 9, 4)
# bordes de los caminos con la hierba: hierba que invade y junta oscura
for (m, ramp) in ((cam | pla, CAMINO),):
    borde = m & ~binary_erosion(m)
    S.a[borde] = (*ramp[0], 255)
    fuera = binary_dilation(m, iterations=2) & ~m & px(mb('.,'))
    ys, xs = np.nonzero(fuera)
    for y, x in zip(ys, xs):
        if g.random() < 0.35: S.p(x, y, HIERBA[1])
    # matas de hierba que pisan el borde
    ys, xs = np.nonzero(borde)
    for y, x in zip(ys, xs):
        if g.random() < 0.08:
            S.p(x, y, HIERBA[4]); S.p(x, y - 1, HIERBA[5]); S.p(x + 1, y, HIERBA[3])
# hierbajos entre las losas
ys, xs = np.nonzero(cam)
for y, x in zip(ys, xs):
    if g.random() < 0.004: S.p(x, y, HIERBA[3]); S.p(x + 1, y - 1, HIERBA[4])

# andén: losas grises claras y franja de aviso junto a la vía
def losas_cuadradas(mask, ramp, lado, sem):
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        i, j = x % lado, y % lado
        c = ramp[1] if (i == lado - 1 or j == lado - 1) else ramp[4] if (i == 0 or j == 0) else ramp[3 if ((x // lado) * 3 + (y // lado) * 5) % 4 else 2]
        S.a[y, x] = (*c, 255)
losas_cuadradas(and_, GRIS, 10, 5)
for y in range(GH):
    for x in range(GW):
        if base(x, y) == '_' and at(x + 1, y) == '|':
            S.r(x * T + T - 4, y * T, 3, T, (222, 196, 96)); S.vl(x * T + T - 1, y * T, T, GRIS[0])

# vía: balasto, traviesas y carriles
for y in range(GH):
    for x in range(GW):
        if at(x, y) != '|': continue
        x0, y0 = x * T, y * T
        for j in range(T):
            for i in range(T):
                S.p(x0 + i, y0 + j, GRIS[1 + ((i * 7 + j * 3 + x0) % 5 == 0) + ((i + j) % 4 == 0)])
        for j in range(0, T, 5):
            S.r(x0 + 1, y0 + j, T - 2, 3, MAD[2]); S.hl(x0 + 1, y0 + j, T - 2, MAD[3]); S.hl(x0 + 1, y0 + j + 2, T - 2, MAD[1])
        for rx in (4, 14):
            S.r(x0 + rx, y0, 2, T, GRIS[4]); S.vl(x0 + rx, y0, T, GRIS[5]); S.vl(x0 + rx + 2, y0, T, GRIS[0])

# ---------------------------------------------------------------- acequias: muro de piedra, agua con corriente y espuma
agua_m = px(celdas('~'))
muro_m = px(mb('p'))
def sillares(mask, sem):
    """Bloques de piedra clara de la lámina (8x6) con junta, luz arriba y alguna mancha de musgo."""
    r = np.random.default_rng(sem)
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        f = y // 6; off = (f % 2) * 4
        i, j = (x + off) % 8, y % 6
        k = ((x + off) // 8 * 7 + f * 11) % 5
        c = MURO[1] if (i == 7 or j == 5) else MURO[5] if j == 0 else MURO[4] if i == 0 else MURO[3 if k else 2]
        if k == 0 and (x + y) % 9 == 0: c = (92, 120, 60)
        S.a[y, x] = (*c, 255)
sillares(muro_m, 7)
ys, xs = np.nonzero(agua_m)
for y, x in zip(ys, xs):
    k = math.sin(x * 0.7 + y * 0.18) + math.sin(y * 0.41 - x * 0.2)
    c = AGUA[3] if k > 1.2 else AGUA[2] if k > -0.8 else AGUA[1]
    if (y * 3 + x * 17) % 41 == 0: c = AGUA[4]
    S.a[y, x] = (*c, 255)
# corriente: trazos claros verticales (fluye hacia el sur)
for _ in range(900):
    y, x = int(g.integers(PH)), int(g.integers(PW))
    if not agua_m[y, x]: continue
    for j in range(int(g.integers(3, 7))):
        if agua_m[min(y + j, PH - 1), x]: S.p(x, y + j, AGUA[4] if j < 2 else AGUA[3])
# orilla: sombra del muro sobre el agua y espuma
sombra_agua = agua_m & binary_dilation(muro_m, iterations=3)
S.a[sombra_agua, :3] = (S.a[sombra_agua, :3] * 0.72).astype(np.uint8)
orilla = agua_m & binary_dilation(muro_m | px(celdas('b')), iterations=1)
for y, x in zip(*np.nonzero(orilla)):
    if (x + y) % 3: S.p(x, y, AGUA[5])
# cara del muro hacia el agua (2 px oscuros)
cara = muro_m & binary_dilation(agua_m, iterations=2)
S.a[cara, :3] = (S.a[cara, :3] * 0.66).astype(np.uint8)

# ramal hacia los huertos de abajo: cauce de piedra con fondo de barro agrietado (el agua va encima, aparte)
ram = celdas('w')
def brazos(x, y):
    """Cauce de la casilla: centro y brazos hacia los vecinos del ramal (N, E, S, O)."""
    con = lambda c: c in 'wGb'
    return (con(at(x, y - 1)), con(at(x + 1, y)), con(at(x, y + 1)), con(at(x - 1, y)))
def cauce_mask(n, e, s, o, ancho=12):
    m = np.zeros((T, T), bool); a = (T - ancho) // 2
    m[a:a + ancho, a:a + ancho] = True
    if n: m[0:a, a:a + ancho] = True
    if s: m[a + ancho:, a:a + ancho] = True
    if o: m[a:a + ancho, 0:a] = True
    if e: m[a:a + ancho, a + ancho:] = True
    return m
for y in range(GH):
    for x in range(GW):
        if not ram[y, x]: continue
        x0, y0 = x * T, y * T
        cm = cauce_mask(*brazos(x, y))
        # muro alrededor del cauce
        sub = np.zeros((PH, PW), bool); sub[y0:y0 + T, x0:x0 + T] = ~cm
        sillares(sub, x * 13 + y)
        for j in range(T):
            for i in range(T):
                if cm[j, i]:
                    c = BARRO[2 + ((i * 3 + j * 7 + x) % 5 == 0)]
                    if (i * 5 + j * 11 + y * 3) % 17 == 0 or (i + j * 2 + x) % 13 == 0: c = BARRO[0]
                    S.p(x0 + i, y0 + j, c)
        # grietas y sombra interior
        for j in range(T):
            for i in range(T):
                if cm[j, i] and (j == 0 or not cm[j - 1, i]): S.p(x0 + i, y0 + j, BARRO[0])
                if cm[j, i] and (i == 0 or not cm[j, i - 1]): S.p(x0 + i, y0 + j, BARRO[1])

# puentes de tablas (sobre la acequia y el ramal), con pretil oscuro
for y in range(GH):
    for x in range(GW):
        if at(x, y) != 'b': continue
        x0, y0 = x * T, y * T
        for i in range(T):
            S.r(x0 + i, y0 + 2, 1, T - 4, MAD[4] if i % 5 else MAD[2])
            if i % 5 == 1: S.p(x0 + i, y0 + 3, MAD[5])
        S.r(x0, y0, T, 2, MAD[1]); S.r(x0, y0 + T - 2, T, 2, MAD[1]); S.hl(x0, y0, T, O); S.hl(x0, y0 + T - 1, T, O)
        for i in (2, T - 4): S.r(x0 + i, y0 + T - 4, 2, 3, MAD[1])

# sombras de pie de los árboles y del seto
for y in range(GH):
    for x in range(GW):
        c = at(x, y)
        if c not in 'nNT': continue
        cx, cy, rx, ry = x * T + T / 2, y * T + T - 2, (12 if c != 'T' else 14), 5
        for j in range(int(cy - ry), int(cy + ry) + 1):
            for i in range(int(cx - rx), int(cx + rx) + 1):
                if 0 <= i < PW and 0 <= j < PH and ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1:
                    S.a[j, i, :3] = (S.a[j, i, :3] * 0.72).astype(np.uint8)

Image.fromarray(S.a, 'RGBA').save(f'{kit.OUT}/suelo.png', optimize=True)
man['suelo'] = {'w': S.w, 'h': S.h, 'escala': 2}
print('suelo', S.w, 'x', S.h)

# agua del ramal (cuando corre): una pieza por combinación de brazos N-E-S-O
def agua_ramal(n, e, s, o):
    lz = L(T, T); cm = cauce_mask(n, e, s, o, 12)
    for j in range(T):
        for i in range(T):
            if not cm[j, i]: continue
            k = math.sin(i * 0.9 + j * 0.3) + math.sin(j * 0.5 - i * 0.4)
            c = AGUA[3] if k > 1.1 else AGUA[2] if k > -0.7 else AGUA[1]
            bord = (j == 0 or not cm[j - 1, i]) or (i == 0 or not cm[j, i - 1]) or (j == T - 1 or not cm[j + 1, i]) or (i == T - 1 or not cm[j, i + 1])
            if bord and ((i + j) % 3): c = AGUA[5]
            lz.p(i, j, c)
    return lz
for bits in range(16):
    n, e, s, o = bool(bits & 8), bool(bits & 4), bool(bits & 2), bool(bits & 1)
    guardar(f'agua{bits}', agua_ramal(n, e, s, o))

print('suelo listo')

#### PIEZAS

# =================================================================================================
# PIEZAS CON ALTURA (fila 1) — se guardan x2 y se apoyan en el borde de abajo de su huella
# =================================================================================================
def sombra_pie(lz, cx, cy, rx, ry):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= x < lz.w and 0 <= y < lz.h and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and not lz.a[y, x, 3]: lz.p(x, y, (20, 30, 16), 90)

def fruta(lz, x, y, ramp=NARANJA, r=2):
    """Naranja de la lámina: bola de 4-5 px con brillo arriba a la izquierda y sombra abajo."""
    for j in range(-r, r + 1):
        for i in range(-r, r + 1):
            d = i * i + j * j
            if d > r * r + 1: continue
            c = ramp[1] if (j >= r - 0 or (i >= r and j >= 0)) else ramp[2] if (i + j > 0) else ramp[3]
            lz.p(x + i, y + j, c)
    lz.p(x - 1, y - 1, ramp[5]); lz.p(x - 1, y - 2, ramp[4]); lz.p(x - r - 1, y, O); lz.p(x + r + 1, y, O); lz.p(x, y - r - 1, O); lz.p(x, y + r + 1, O)

def naranjo(sem, ramp=HOJA, frutas=22, ancho=54, alto=64, frutos=NARANJA, manchas=0, caidas=0):
    """Naranjo de la lámina: copa ancha de racimos de hojas con luz arriba-izquierda, cargada de naranjas,
    tronco corto con raíces y sombra en el suelo."""
    r = np.random.default_rng(sem); lz = L(ancho, alto)
    cx = ancho // 2
    copa_b = alto - 16
    for y in range(copa_b - 12, alto - 3):
        ab = 3 + (1 if y > alto - 9 else 0) + (2 if y > alto - 6 else 0)
        for x in range(cx - ab, cx + ab):
            k = (x - cx + ab) / (2 * ab)
            c = MAD[4] if k < 0.25 else MAD[3] if k < 0.55 else MAD[2] if k < 0.85 else MAD[1]
            if (x * 3 + y * 5) % 11 == 0: c = MAD[1]
            lz.p(x, y, c)
    for i in range(4): lz.p(cx - 5 - i, alto - 4 + (i > 1), MAD[2]); lz.p(cx + 4 + i, alto - 4 + (i > 1), MAD[2])
    lz.p(cx - 2, copa_b - 4, MAD[1]); lz.p(cx + 1, copa_b - 6, MAD[1])           # ramas que asoman
    bolas = []
    for _ in range(40):
        a = r.uniform(0, 2 * math.pi); d = r.uniform(0, 1) ** 0.55
        bolas.append((cx + math.cos(a) * d * (ancho / 2 - 8), copa_b / 2 + 2 + math.sin(a) * d * (copa_b / 2 - 6), r.uniform(5, 8)))
    for (bx, by, rr) in sorted(bolas, key=lambda b: b[1] - b[0] * 0.2):
        disco(lz, bx, by, rr, ramp)
    # hojas sueltas en el borde de la copa y vetas claras
    for _ in range(70):
        x, y = int(r.integers(2, ancho - 2)), int(r.integers(1, copa_b))
        if lz.a[y, x, 3]:
            lz.p(x, y, ramp[-1] if r.random() < 0.5 else ramp[-2])
            if r.random() < 0.3: lz.p(x + 1, y - 1, ramp[-1])
    for _ in range(manchas):
        x, y = int(r.integers(4, ancho - 4)), int(r.integers(copa_b // 3, copa_b))
        if lz.a[y, x, 3]:
            for (i, j) in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 1)): lz.p(x + i, y + j, (26, 20, 18) if (i + j) % 2 == 0 else (70, 56, 28))
    hechas = 0; intentos = 0
    sitios = []
    while hechas < frutas and intentos < 600:
        intentos += 1
        x, y = int(r.integers(6, ancho - 6)), int(r.integers(5, copa_b - 2))
        if not (lz.a[y, x, 3] and lz.a[y - 3, x, 3] and lz.a[y + 3, x, 3]): continue
        if any(abs(x - a) < 6 and abs(y - b) < 6 for a, b in sitios): continue
        sitios.append((x, y)); hechas += 1
    lz.contorno()
    for (x, y) in sitios: fruta(lz, x, y, frutos)
    out = L(ancho + 4, alto + 3)
    sombra_pie(out, cx + 2, alto, ancho / 2 - 6, 3)
    out.pegar(lz, 2, 0)
    for _ in range(caidas):
        x = int(r.integers(6, ancho - 4)); out.r(x, alto - 1 + int(r.integers(0, 3)), 3, 3, frutos[2]); out.p(x, alto - 1, frutos[4])
    return out

for k in range(3): guardar(f'naranjo{k}', naranjo(300 + k * 17))
guardar('naranjo_enfermo', naranjo(410, ramp=[(30, 34, 22), (44, 52, 26), (62, 72, 32), (84, 92, 38), (110, 112, 44), (136, 132, 56), (160, 150, 70)], frutas=8, manchas=40))
guardar('naranjo_mustio', naranjo(420, ramp=HOJA_MUS, frutas=6, caidas=6))
for k in range(3): guardar(f'seto{k}', naranjo(500 + k * 23, ramp=HOJA_OSC, frutas=5, ancho=50, alto=58))

def tocon_quemado():
    lz = L(30, 26)
    for y in range(8, 22):
        for x in range(9, 21):
            k = (x - 9) / 12
            lz.p(x, y, (40, 30, 28) if k < 0.3 else (28, 22, 22) if k < 0.7 else (18, 14, 14))
    for (x, d) in [(6, 2), (22, 2), (12, 0), (18, 0)]: lz.r(x, 19 - d, 3, 3 + d, (30, 24, 22))
    for y in range(4, 10):
        for x in range(10, 20):
            if ((x - 15) / 5) ** 2 + ((y - 7) / 3) ** 2 <= 1: lz.p(x, y, (60, 52, 48) if (x + y) % 3 else (230, 110, 40) if (x * y) % 7 == 0 else (90, 80, 72))
    for (x, y) in [(5, 23), (9, 24), (14, 24), (20, 23), (24, 24), (2, 24)]: lz.r(x, y, 3, 2, (70, 66, 62)); lz.p(x + 1, y, (150, 146, 140))
    lz.r(19, 1, 2, 7, (34, 28, 26)); lz.p(21, 2, (34, 28, 26))
    lz.contorno(); return lz
guardar('tocon_quemado', tocon_quemado())

def valla():
    """Valla de la lámina: postes con capuchón y dos travesaños (continúa en las casillas vecinas)."""
    lz = L(T, 18)
    for y0 in (6, 11):
        lz.r(0, y0, T, 3, MAD[3]); lz.hl(0, y0, T, MAD[5]); lz.hl(0, y0 + 2, T, MAD[1])
    for x0 in (2, 12):
        lz.r(x0, 2, 4, 15, MAD[3]); lz.vl(x0, 2, 15, MAD[4]); lz.vl(x0 + 3, 2, 15, MAD[1]); lz.r(x0, 1, 4, 2, MAD[5]); lz.r(x0 + 1, 0, 2, 1, MAD[4])
    a = lz.a.copy(); lz.contorno()
    lz.a[:, 0] = np.where(a[:, 0, 3:4] > 0, a[:, 0], lz.a[:, 0]); lz.a[:, -1] = np.where(a[:, -1, 3:4] > 0, a[:, -1], lz.a[:, -1])
    return lz
guardar('valla', valla())

def farola():
    """Farola del huerto: poste de madera con brazo y farol colgado de luz cálida."""
    lz = L(24, 60)
    lz.r(5, 6, 4, 52, MAD[3]); lz.vl(5, 6, 52, MAD[4]); lz.vl(8, 6, 52, MAD[1])
    lz.r(3, 54, 8, 4, MAD[2]); lz.hl(3, 54, 8, MAD[4])
    lz.r(5, 5, 16, 3, MAD[3]); lz.hl(5, 5, 16, MAD[5]); lz.hl(5, 7, 16, MAD[1])
    linea(lz, 9, 14, 14, 8, MAD[2], 1)
    lz.vl(17, 8, 3, HIERRO[2])
    lz.r(13, 11, 9, 2, HIERRO[1]); lz.r(14, 13, 7, 10, O); lz.r(15, 14, 5, 8, LUZ[3]); lz.r(16, 15, 2, 4, LUZ[4]); lz.hl(15, 21, 5, LUZ[1])
    lz.r(13, 23, 9, 2, HIERRO[1]); lz.p(17, 25, HIERRO[2])
    lz.luces.append((17, 18, 40))
    lz.contorno(); return lz
guardar('farola', farola())

def flores(sem, flor):
    """Mata de flores rosas de la lámina: hojas oscuras y flores de cinco pétalos con centro amarillo."""
    r = np.random.default_rng(sem); lz = L(28, 24)
    for _ in range(11): disco(lz, r.uniform(7, 21), r.uniform(9, 17), r.uniform(4, 6.5), HOJA)
    lz.contorno()
    for _ in range(6):
        x, y = int(r.integers(6, 22)), int(r.integers(6, 17))
        for (i, j) in ((0, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)): lz.p(x + i, y + j, flor[2])
        lz.p(x, y - 2, flor[1]); lz.p(x - 2, y, flor[1]); lz.p(x + 2, y, flor[1]); lz.p(x, y, (250, 214, 90)); lz.p(x - 1, y - 1, flor[3])
    return lz
guardar('flores0', flores(31, ROSA)); guardar('flores1', flores(37, [(170, 90, 30), (230, 140, 60), (250, 190, 100), (255, 226, 160)]))

def caja(frutos=NARANJA, ancho=20, alto=16, llena=True):
    """Caja de tablas con su carga de fruta (como las de la empaquetadora y el huerto)."""
    lz = L(ancho, alto)
    lz.r(0, 5, ancho, alto - 5, MAD[3])
    for y in (5, 9, 13):
        if y < alto: lz.hl(0, y, ancho, MAD[4]); lz.hl(0, min(y + 3, alto - 1), ancho, MAD[2])
    lz.r(0, 5, 2, alto - 5, MAD[2]); lz.r(ancho - 2, 5, 2, alto - 5, MAD[2]); lz.hl(0, alto - 1, ancho, MAD[1])
    if llena:
        for (x, y) in [(3, 4), (8, 3), (13, 4), (5, 1), (11, 1), (16, 3)]:
            if x < ancho - 2: fruta(lz, x, y, frutos, 2)
    lz.contorno(); return lz
guardar('cajas', caja())
for nom, fr in (('caja_limones', LIMON), ('caja_manzanas', MANZANA)): guardar(nom, caja(fr))

def cesta():
    lz = L(18, 14)
    for y in range(5, 13):
        w = 7 + (1 if y < 11 else 0)
        for x in range(9 - w, 9 + w):
            lz.p(x, y, OCRE[4] if (x + y) % 3 == 0 else OCRE[3] if (x - y) % 4 else OCRE[2])
    lz.hl(1, 5, 16, OCRE[5]); lz.hl(2, 12, 14, OCRE[1])
    for (x, y) in [(5, 4), (9, 3), (13, 4), (7, 1)]: fruta(lz, x, y, NARANJA, 2)
    lz.contorno(); return lz
guardar('cesta', cesta())

def escalera():
    """Escalera de tijera apoyada en el naranjo, con una cesta al pie."""
    lz = L(26, 50)
    linea(lz, 4, 46, 11, 2, MAD[3], 2); linea(lz, 15, 46, 13, 2, MAD[2], 2)
    linea(lz, 5, 46, 12, 2, MAD[5], 1)
    for k in range(6):
        y = 8 + k * 7; xa = 4 + (46 - y) * 7 / 44
        lz.r(round(12 - (y - 2) * 7 / 44 + 1), y, round(4 + (y - 2) * 6 / 44), 2, MAD[4])
    lz.pegar(cesta(), 12, 36)
    lz.contorno(); return lz
guardar('escalera', escalera())

def banco():
    lz = L(24, 16)
    lz.r(1, 4, 22, 4, MAD[3]); lz.hl(1, 4, 22, MAD[5]); lz.hl(1, 7, 22, MAD[1])
    lz.r(1, 0, 22, 3, MAD[3]); lz.hl(1, 0, 22, MAD[4])
    for x in (3, 19): lz.r(x, 8, 2, 7, MAD[2]); lz.r(x, 1, 2, 4, MAD[2])
    lz.contorno(); return lz
guardar('banco', banco())

def carretilla():
    lz = L(28, 22)
    lz.r(2, 4, 20, 10, MAD[3]); lz.hl(2, 4, 20, MAD[5]); lz.hl(2, 9, 20, MAD[2]); lz.hl(2, 13, 20, MAD[1])
    for (x, y) in [(5, 3), (10, 2), (15, 3), (19, 2), (8, 0), (13, 0)]: fruta(lz, x, y, LIMON, 2)
    for x in (6, 18):
        for j in range(-3, 4):
            for i in range(-3, 4):
                if i * i + j * j <= 10: lz.p(x + i, 17 + j, MAD[1] if i * i + j * j > 5 else MAD[3])
        lz.p(x, 17, MAD[5])
    linea(lz, 22, 6, 27, 10, MAD[2], 2)
    lz.contorno(); return lz
guardar('carretilla', carretilla())

def tablon():
    lz = L(40, 40)
    for x in (4, 34): lz.r(x, 14, 3, 25, MAD[2]); lz.vl(x, 14, 25, MAD[4])
    lz.r(1, 2, 38, 24, MAD[2]); lz.r(2, 3, 36, 22, MAD[4]); lz.r(3, 4, 34, 20, MAD[3])
    for (x, y, w, h, c) in [(5, 6, 9, 11, (236, 226, 200)), (16, 5, 10, 8, (226, 214, 186)), (28, 7, 7, 10, (240, 232, 206)), (17, 15, 8, 7, (236, 226, 200))]:
        lz.r(x, y, w, h, c); lz.p(x + w // 2, y, (190, 50, 40))
        for k in range(y + 2, y + h - 1, 2): lz.hl(x + 1, k, w - 3, (120, 104, 90))
    lz.r(0, 0, 40, 3, TEJA_R[3]); lz.hl(0, 0, 40, TEJA_R[5]); lz.hl(0, 2, 40, TEJA_R[1])
    lz.contorno(); return lz
guardar('tablon', tablon())

def palanca():
    lz = L(16, 30)
    lz.r(2, 24, 12, 5, GRIS[2]); lz.hl(2, 24, 12, GRIS[4])
    linea(lz, 7, 24, 11, 4, HIERRO[3], 2); lz.r(9, 1, 5, 4, (190, 46, 40)); lz.p(10, 1, (236, 120, 100))
    lz.contorno(); return lz
guardar('palanca', palanca())

def verja(abierta):
    lz = L(40, 40)
    for x in (0, 36): lz.r(x, 4, 4, 34, GRIS[2]); lz.vl(x, 4, 34, GRIS[4]); lz.r(x - 1 if x else 0, 2, 5, 3, GRIS[3])
    if not abierta:
        for x in range(5, 36, 4): lz.r(x, 10, 2, 26, HIERRO[2]); lz.p(x, 9, HIERRO[3]); lz.p(x + 1, 8, HIERRO[3])
        lz.r(4, 12, 32, 2, HIERRO[3]); lz.r(4, 30, 32, 2, HIERRO[3])
        lz.r(18, 18, 5, 6, (200, 170, 60)); lz.r(19, 16, 3, 2, HIERRO[3])
    else:
        for x in range(5, 12, 3): lz.r(x, 10, 2, 26, HIERRO[2])
        lz.r(4, 12, 9, 2, HIERRO[3]); lz.r(4, 30, 9, 2, HIERRO[3])
    lz.contorno(); return lz
guardar('verja', verja(False)); guardar('verja_abierta', verja(True))

def compuerta(candado):
    """Compuerta del ramal: dos pilares de sillar, tablero de madera, husillo y rueda de radios (lámina)."""
    lz = L(26, 48)
    for x0 in (0, 20):
        for y in range(18, 46):
            for x in range(x0, x0 + 6):
                f = (y - 18) // 5; i = (x - x0 + f * 3) % 6
                lz.p(x, y, MURO[1] if (y - 18) % 5 == 4 or i == 5 else MURO[4] if (y - 18) % 5 == 0 else MURO[3])
    lz.r(5, 26, 16, 18, MAD[3])
    for y in range(26, 44, 4): lz.hl(5, y, 16, MAD[4]); lz.hl(5, y + 3, 16, MAD[2])
    lz.r(0, 16, 26, 3, MAD[2]); lz.hl(0, 16, 26, MAD[4])
    lz.r(12, 4, 2, 22, HIERRO[3]); lz.vl(12, 4, 22, HIERRO[4])
    cx, cy, rr = 13, 9, 8
    for j in range(-rr, rr + 1):
        for i in range(-rr, rr + 1):
            d = math.hypot(i, j)
            if rr - 1.6 <= d <= rr: lz.p(cx + i, cy + j, MAD[3] if j < 0 else MAD[2])
    for a in range(0, 360, 45):
        linea(lz, cx, cy, cx + math.cos(math.radians(a)) * (rr - 1), cy + math.sin(math.radians(a)) * (rr - 1), MAD[4], 1)
    lz.r(cx - 1, cy - 1, 3, 3, HIERRO[3])
    if candado:
        lz.r(9, 30, 8, 7, (200, 168, 56)); lz.hl(9, 30, 8, (240, 210, 110)); lz.r(10, 27, 6, 3, HIERRO[3]); lz.r(11, 28, 4, 2, (0, 0, 0, 0)[:3])
        lz.r(12, 32, 2, 3, O)
        for x in range(5, 21, 2): lz.p(x, 29 + (x % 4 == 1), HIERRO[3])
        lz.r(18, 34, 5, 6, (176, 40, 40)); lz.p(19, 35, (240, 200, 90))
    lz.contorno(); return lz
guardar('compuerta', compuerta(False)); guardar('compuerta_candado', compuerta(True))

def rueda():
    """Rueda de riego sobre el bordillo de la acequia mayor (trabajo «Turno de riego»)."""
    lz = L(28, 40)
    lz.r(2, 30, 24, 8, MURO[3]); lz.hl(2, 30, 24, MURO[5]); lz.hl(2, 37, 24, MURO[1])
    for x in (5, 21): lz.r(x, 8, 3, 23, MAD[3]); lz.vl(x, 8, 23, MAD[4])
    lz.r(5, 8, 19, 2, MAD[2])
    cx, cy, rr = 14, 18, 9
    for j in range(-rr, rr + 1):
        for i in range(-rr, rr + 1):
            d = math.hypot(i, j)
            if rr - 1.8 <= d <= rr: lz.p(cx + i, cy + j, MAD[4] if j < 0 else MAD[2])
    for a in range(0, 360, 45):
        linea(lz, cx, cy, cx + math.cos(math.radians(a)) * (rr - 1), cy + math.sin(math.radians(a)) * (rr - 1), MAD[3], 1)
    lz.r(cx - 1, cy - 1, 3, 3, HIERRO[3])
    for (x, y) in [(3, 39), (9, 39), (16, 39), (22, 39)]: lz.r(x, y - 1, 3, 1, AGUA[5])
    lz.contorno(); return lz
guardar('rueda', rueda())
def pozo():
    """Pozo de la plaza: brocal de sillar, tejadillo de teja roja sobre dos postes, cubo y polea."""
    lz = L(30, 50)
    for y in range(32, 48):
        for x in range(2, 28):
            f = (y - 32) // 4; i = (x + f * 3) % 7
            lz.p(x, y, MURO[1] if (y - 32) % 4 == 3 or i == 6 else MURO[4] if (y - 32) % 4 == 0 else MURO[3])
    lz.r(4, 30, 22, 4, (24, 40, 52)); lz.hl(4, 30, 22, MURO[5]); lz.r(6, 31, 18, 2, AGUA[1])
    for x in (4, 23): lz.r(x, 8, 3, 24, MAD[3]); lz.vl(x, 8, 24, MAD[4]); lz.vl(x + 2, 8, 24, MAD[1])
    lz.r(4, 14, 22, 2, MAD[2]); lz.r(13, 12, 4, 5, MAD[4])
    lz.vl(15, 16, 8, (150, 130, 100)); lz.r(12, 24, 7, 6, MAD[3]); lz.hl(12, 24, 7, HIERRO[3]); lz.hl(12, 29, 7, HIERRO[2])
    tejado(lz, 0, 0, 30, 10, TEJA_R, 33)
    lz.contorno(); return lz
guardar('pozo', pozo())

def barril_flores():
    lz = L(22, 26)
    lz.r(3, 12, 16, 13, MAD[3])
    for x in range(3, 19, 4): lz.vl(x, 12, 13, MAD[2])
    for y in (14, 21): lz.hl(3, y, 16, HIERRO[2])
    lz.hl(3, 12, 16, MAD[5])
    for (x, y, r) in [(11, 8, 5), (6, 10, 3.5), (16, 10, 3.5), (11, 4, 3)]: disco(lz, x, y, r, HOJA)
    for (x, y, c) in [(8, 6, ROSA[2]), (14, 5, ROSA[2]), (11, 9, (250, 210, 90)), (5, 9, ROSA[3]), (17, 8, (250, 246, 236))]:
        lz.p(x, y, c); lz.p(x + 1, y, c); lz.p(x, y + 1, osc2(c, 0.8))
    lz.contorno(); return lz
guardar('barril_flores', barril_flores())
print('piezas del huerto', len(man))

#### EDIFICIOS

# =================================================================================================
# EDIFICIOS (fila 1): adobe encalado con vigas de madera vista, teja roja curva, postigos verdes,
# jardineras, faroles; letreros de tabla con su icono (el texto se escribe ya ampliado, como en el 12)
# =================================================================================================
H_ED, TECHO, ALERO = 100, 6, 46

def icono11(lz, tipo, x, y):
    if tipo == 'naranja':
        fruta(lz, x + 3, y + 5, NARANJA, 2); fruta(lz, x + 7, y + 4, NARANJA, 2); lz.r(x + 4, y, 3, 2, HOJA[4])
    elif tipo == 'herramienta':
        linea(lz, x + 1, y + 8, x + 7, y + 1, MAD[3], 1); lz.r(x + 6, y, 4, 3, HIERRO[3]); linea(lz, x + 8, y + 8, x + 3, y + 2, MAD[2], 1); lz.r(x + 1, y + 1, 3, 2, HIERRO[3])
    elif tipo == 'brote':
        lz.vl(x + 5, y + 3, 6, HOJA[3]); lz.r(x + 1, y + 2, 4, 3, HOJA[5]); lz.r(x + 6, y + 1, 4, 3, HOJA[5]); lz.p(x + 1, y + 2, HOJA[6]); lz.r(x + 3, y + 8, 5, 2, MAD[2])
    elif tipo == 'libro':
        lz.r(x, y + 1, 10, 8, (232, 222, 196)); lz.vl(x + 5, y + 1, 8, MAD[2]); lz.hl(x, y + 8, 10, MAD[2])
        for k in (3, 5): lz.hl(x + 1, y + k, 3, (120, 110, 100)); lz.hl(x + 6, y + k, 3, (120, 110, 100))
    elif tipo == 'casa':
        lz.r(x + 1, y + 4, 8, 5, ADOBE[3]); linea(lz, x, y + 4, x + 5, y, TEJA_R[3], 1); linea(lz, x + 5, y, x + 10, y + 4, TEJA_R[3], 1); lz.r(x + 4, y + 6, 2, 3, MAD[2])
    else: icono(lz, tipo, x, y)

def letrero11(lz, x, y, w, h, tipo, texto, centro=None):
    """Tabla con icono; devuelve la función que escribe el texto ya ampliado (x2)."""
    w = max(w, ancho_letrero(texto))
    if centro is not None: x = centro - w // 2
    x = max(2, min(lz.w - w - 2, x))
    lz.pegar(tabla_letrero(w, h), x, y)
    icono11(lz, tipo, x + 4, y + (h - 9) // 2)
    def escribir(im):
        from PIL import ImageDraw
        d = ImageDraw.Draw(im); f = fuente(14)
        izq, der = (x + 16) * 2, (x + w - 3) * 2
        d.text(((izq + der) / 2, (y + h / 2) * 2 + 1), texto, font=f, fill=(46, 32, 24), anchor='mm')
    return escribir

def entramado(lz, x0, y0, w, h, ramp=ADOBE, sem=0, vigas=True):
    """Muro de adobe encalado con grano y desconchones, postes de madera en las esquinas y viga bajo el alero."""
    revoque(lz, x0, y0, w, h, ramp, sem, esquinas=False)
    if vigas:
        for xx in (x0, x0 + w - 4):
            lz.r(xx, y0, 4, h, MAD[3]); lz.vl(xx, y0, h, MAD[4]); lz.vl(xx + 3, y0, h, MAD[1])
        lz.r(x0, y0, w, 4, MAD[3]); lz.hl(x0, y0, w, MAD[5]); lz.hl(x0, y0 + 3, w, MAD[1])
        for xx in range(x0 + 10, x0 + w - 6, 22): lz.r(xx, y0 + 4, 3, 3, MAD[2]); lz.p(xx + 1, y0 + 6, MAD[1])   # cabezas de viga

def zocalo(lz, W, H):
    for x in range(1, W - 1):
        for y in range(H - 6, H - 1):
            i = (x + (y // 3) * 3) % 7
            lz.p(x, y, MURO[1] if i == 6 or y == H - 2 else MURO[4] if y == H - 6 else MURO[3])
    lz.hl(0, H - 1, W, O)

def base_casa(W, H, muro=ADOBE, sem=0, teja=TEJA_R, vigas=True, techo=TECHO, alero=ALERO):
    lz = L(W, H)
    entramado(lz, 1, alero - 2, W - 2, H - alero + 2, muro, sem, vigas)
    lz.vl(0, alero, H - alero, O); lz.vl(W - 1, alero, H - alero, O)
    tejado(lz, 0, techo + 6, W, alero - techo - 6, teja, sem)
    lz.sombrear(1, alero, W - 2, 4, 0.6); lz.sombrear(1, alero + 4, W - 2, 2, 0.84)
    zocalo(lz, W, H)
    return lz

def puerta11(lz, x, y, w=16, h=34, arco=False):
    puerta(lz, x, y, w, h, arco, MAD)

def ristra(lz, x, y, n=5, c=((190, 40, 30), (220, 70, 40))):
    """Ristra de pimientos colgada junto a la puerta."""
    lz.vl(x, y, 2, MAD[1])
    for k in range(n): lz.r(x - 1, y + 2 + k * 3, 3, 3, c[k % 2]); lz.p(x - 1, y + 2 + k * 3, (250, 140, 110))

def maceta(lz, x, y, flor=ROSA):
    lz.r(x, y + 5, 8, 6, (170, 86, 56)); lz.hl(x, y + 5, 8, (206, 120, 80)); lz.hl(x + 1, y + 10, 6, (120, 60, 40))
    for (i, j, r) in ((4, 3, 3.2), (2, 4, 2.3), (6, 4, 2.3)): disco(lz, x + i, y + j, r, HOJA)
    lz.p(x + 3, y + 1, flor[2]); lz.p(x + 5, y + 3, flor[2]); lz.p(x + 2, y + 3, flor[3])

def casa11(w, door, sem, muro=ADOBE, ventanas=None, farol=None, extra=None):
    W = w * T; lz = base_casa(W, H_ED, muro, sem)
    puerta11(lz, door * T + 2, H_ED - 40, 16, 34, arco=sem % 3 == 0)
    cols = ventanas if ventanas is not None else [c for c in range(w) if abs(c - door) >= 2 or (abs(c - door) == 1 and w <= 4 and c in (0, w - 1))][:2]
    for k, c in enumerate(cols):
        ventana(lz, c * T + 3, ALERO + 12, 14, 16, (sem + k) % 3 != 0, True, True)
    if farol is not None: farol_pared(lz, farol, ALERO + 9)
    if extra == 'ristra': ristra(lz, door * T + (19 if door * T + 24 < W else -3), ALERO + 8)
    if extra == 'macetas':
        for xx in (door * T - 9, door * T + 21):
            if 2 <= xx <= W - 10: maceta(lz, xx, H_ED - 17)
    if extra == 'cesta':
        xx = door * T + 22 if door * T + 40 < W else door * T - 18
        lz.pegar(cesta(), max(2, xx), H_ED - 18)
    lz.contorno()
    return lz

ED = {e['id']: e for e in PL['edificios']}
MUROS = [ADOBE, [(124, 92, 70), (184, 140, 108), (212, 170, 132), (226, 188, 150), (238, 204, 170), (248, 224, 196)],
         [(120, 100, 70), (176, 150, 104), (206, 182, 132), (222, 200, 152), (234, 216, 174), (246, 234, 204)]]
for k, cid in enumerate(PL['casas']):
    e = ED[cid]
    lz = casa11(e['w'], e['puerta'], 700 + k * 31, MUROS[k % 3], farol=(e['puerta'] * T + 21) if k % 2 == 0 and e['puerta'] * T + 34 <= e['w'] * T else None,
                extra=['macetas', 'ristra', 'cesta'][k % 3])
    guardar(cid, lz, casillas=e['w'], puerta=e['puerta'])

def acogida():
    e = ED['acogida']; W = e['w'] * T
    lz = base_casa(W, H_ED, MUROS[1], 801)
    puerta11(lz, e['puerta'] * T + 2, H_ED - 40)
    ventana(lz, 4 * T + 3, ALERO + 12, 14, 16, True, True, True)
    ventana(lz, 0 * T + 9, ALERO + 12, 12, 16, True, False, True)
    farol_pared(lz, e['puerta'] * T + 21, ALERO + 9)
    esc = letrero11(lz, 0, ALERO + 1, 60, 13, 'casa', 'Acogida', centro=W // 2)
    for xx in (e['puerta'] * T - 10,): maceta(lz, xx, H_ED - 17)
    lz.contorno(); return lz, esc
lz, esc = acogida(); guardar('acogida', lz, esc, casillas=ED['acogida']['w'], puerta=ED['acogida']['puerta'])

def tienda11(id_, muro, tipo, texto, vigas=True, tablas_muro=False, genero='latas'):
    e = ED[id_]; W = e['w'] * T
    lz = base_casa(W, H_ED, muro, 900 + len(texto), vigas=vigas)
    if tablas_muro:
        tablas(lz, 1, ALERO + 2, W - 2, H_ED - ALERO - 8, MAD); lz.sombrear(1, ALERO + 2, W - 2, 3, 0.7)
        for xx in (1, W - 5): lz.r(xx, ALERO, 4, H_ED - ALERO - 6, MAD[2]); lz.vl(xx, ALERO, H_ED - ALERO - 6, MAD[4])
        zocalo(lz, W, H_ED)
    px = e['puerta'] * T + 2
    puerta11(lz, px, H_ED - 40)
    esc = letrero11(lz, 0, ALERO + 1, 60, 13, tipo, texto, centro=W // 2)
    # escaparate a un lado de la puerta
    lado = (px + 22, W - 6) if px < W // 2 else (6, px - 6)
    x0, x1 = lado
    if x1 - x0 >= 20:
        lz.r(x0 - 1, ALERO + 18, x1 - x0 + 2, 22, O); lz.r(x0, ALERO + 19, x1 - x0, 20, (64, 48, 36))
        lz.luces.append(((x0 + x1) / 2, ALERO + 29, (x1 - x0) * 0.8))
        for j in range(20):
            t = j / 20; lz.hl(x0, ALERO + 19 + j, x1 - x0, LUZ[3] if t < 0.15 else LUZ[2] if t < 0.5 else (150, 96, 50))
        lz.hl(x0, ALERO + 29, x1 - x0, MAD[2])
        for xx in range(x0 + 2, x1 - 4, 6):
            if genero == 'latas':
                c = [(150, 156, 160), (110, 150, 120), (176, 130, 80)][(xx // 6) % 3]
                lz.r(xx, ALERO + 23, 4, 6, c); lz.hl(xx, ALERO + 23, 4, osc2(c, 1.25)); lz.r(xx + 1, ALERO + 32, 3, 6, (196, 180, 140))
            elif genero == 'tarros':
                lz.r(xx, ALERO + 23, 4, 6, (200, 214, 214)); lz.r(xx + 1, ALERO + 24, 2, 3, (110, 160, 90) if xx % 12 else (200, 60, 50))
                lz.r(xx, ALERO + 32, 4, 6, (220, 220, 210)); lz.r(xx, ALERO + 32, 4, 1, (150, 150, 150))
        lz.r(x0 - 3, ALERO + 40, x1 - x0 + 6, 2, MAD[4]); lz.hl(x0 - 3, ALERO + 42, x1 - x0 + 6, O)
        if tipo != 'cruz': toldo_rayas(lz, x0 - 3, ALERO + 13, x1 - x0 + 6, 6, TOLDO_R, TOLDO_C)
    otro = (6, px - 6) if px >= W // 2 else (px + 22, W - 6)
    if otro[1] - otro[0] >= 20: ventana(lz, (otro[0] + otro[1]) // 2 - 7, ALERO + 18, 14, 16, True, True, tipo != 'cruz')
    return lz, esc

lz, esc = tienda11('herr', MUROS[2], 'herramienta', 'Herramientas', tablas_muro=True, genero='latas')
# sacos de semillas y aperos al pie
for (xx, c) in ((4, (210, 196, 160)),):
    lz.r(xx, H_ED - 15, 10, 9, c); lz.hl(xx + 2, H_ED - 15, 6, (170, 156, 120)); lz.r(xx + 3, H_ED - 11, 4, 3, HOJA[4])
lz.contorno(); guardar('herr', lz, esc, casillas=ED['herr']['w'], puerta=ED['herr']['puerta'])
lz, esc = tienda11('clinica', BLANCO + [BLANCO[-1]], 'cruz', 'Enfermería', genero='tarros')
lz.r(ED['clinica']['w'] * T - 16, ALERO + 8, 10, 10, (250, 250, 246)); icono(lz, 'cruz', ED['clinica']['w'] * T - 16, ALERO + 8)
lz.contorno(); guardar('clinica', lz, esc, casillas=ED['clinica']['w'], puerta=ED['clinica']['puerta'])

def escuela():
    e = ED['escuela']; W = e['w'] * T
    lz = base_casa(W, H_ED, ADOBE, 951)
    puerta11(lz, e['puerta'] * T + 2, H_ED - 40, arco=True)
    for c in (0, 1, 5, 6):
        if c < e['w']: ventana(lz, c * T + 4, ALERO + 14, 12, 16, c % 2 == 0, False, True)
    esc = letrero11(lz, 0, ALERO + 1, 60, 13, 'libro', 'Escuela', centro=e['puerta'] * T + 10)
    # campana en la cumbrera
    cx = e['puerta'] * T + 10
    for y in range(0, 22):                                                     # espadaña de adobe sobre el tejado
        ww = 8 if y < 4 else 9
        lz.r(cx - ww, y, ww * 2, 1, ADOBE[3] if y > 1 else TEJA_R[3]); lz.p(cx - ww, y, O); lz.p(cx + ww - 1, y, O)
    lz.hl(cx - 9, 0, 18, O); lz.r(cx - 9, 2, 18, 2, TEJA_R[2])
    for j in range(5, 16):
        for i in range(-4, 4):
            if j > 9 or (i + 0.5) ** 2 + (j - 9.5) ** 2 <= 20: lz.p(cx + i, j, (40, 30, 28))
    lz.r(cx - 3, 8, 6, 6, (200, 160, 60)); lz.hl(cx - 3, 8, 6, (240, 210, 120)); lz.hl(cx - 4, 13, 8, (150, 110, 40)); lz.p(cx, 14, (120, 90, 30))
    lz.hl(cx - 9, 21, 18, O)
    lz.contorno(); return lz, esc
lz, esc = escuela(); guardar('escuela', lz, esc, casillas=ED['escuela']['w'], puerta=ED['escuela']['puerta'])

def ayuntamiento():
    """Ayuntamiento del 11: adobe con entramado, frontón de teja con el sello, doble puerta, balcón de madera,
    estandartes granates y farolas; es donde se celebra la Cosecha."""
    e = ED['ayto']; W, H = e['w'] * T, e['h'] * T + 20
    al = 56
    lz = base_casa(W, H, ADOBE, 961, alero=al)
    # frontón central
    cx = W // 2
    for j in range(30):
        ww = 92 - j * 3
        if ww <= 6: break
        for x in range(cx - ww // 2, cx + ww // 2):
            lz.p(x, al - 4 - j, ADOBE[3] if (x * 3 + j) % 11 else ADOBE[2])
        lz.p(cx - ww // 2, al - 4 - j, MAD[2]); lz.p(cx - ww // 2 + 1, al - 4 - j, MAD[3]); lz.p(cx + ww // 2 - 1, al - 4 - j, MAD[2]); lz.p(cx + ww // 2 - 2, al - 4 - j, MAD[3])
    for j in range(32):
        ww = 98 - j * 3
        if ww <= 4: break
        lz.p(cx - ww // 2 - 1, al - 2 - j, TEJA_R[3]); lz.p(cx - ww // 2 - 2, al - 2 - j, TEJA_R[2]); lz.p(cx - ww // 2 - 3, al - 2 - j, O)
        lz.p(cx + ww // 2, al - 2 - j, TEJA_R[3]); lz.p(cx + ww // 2 + 1, al - 2 - j, TEJA_R[2]); lz.p(cx + ww // 2 + 2, al - 2 - j, O)
    icono(lz, 'sello', cx - 5, al - 26)
    # reloj
    for j in range(-6, 7):
        for i in range(-6, 7):
            d = math.hypot(i, j)
            if d <= 6: lz.p(cx + i, al - 12 + j, O if d > 5 else (240, 232, 210))
    lz.vl(cx, al - 16, 4, O); lz.hl(cx, al - 12, 3, O)
    # doble puerta con arco
    px = e['puerta'] * T + 2
    puerta(lz, px, H - 44, 36, 38, True, MAD)
    lz.vl(px + 18, H - 40, 34, O)
    # ventanas con postigos y balcón
    for c in (1, 2, 7, 8):
        ventana(lz, c * T + 3, al + 16, 14, 18, c in (1, 8), True, True)
    lz.r(W // 2 - 34, al + 4, 68, 3, MAD[4]); lz.hl(W // 2 - 34, al + 4, 68, MAD[5])
    for x in range(W // 2 - 34, W // 2 + 34, 4): lz.vl(x, al - 4, 8, MAD[2])
    lz.r(W // 2 - 34, al - 5, 68, 2, MAD[3])
    # estandartes del Capitolio
    for x in (px - 22, px + 44):
        lz.r(x - 1, al + 6, 14, 36, O); lz.r(x, al + 7, 12, 34, (112, 32, 40)); lz.vl(x, al + 7, 34, (140, 46, 52)); lz.vl(x + 11, al + 7, 34, (74, 20, 28))
        lz.r(x + 5, al + 12, 2, 18, (222, 176, 76))
        for k in range(4): lz.p(x + 3, al + 14 + k * 4, (222, 176, 76)); lz.p(x + 8, al + 14 + k * 4, (222, 176, 76))
        for k in range(6): lz.hl(x + k, al + 40 + k // 2, 12 - 2 * k, (112, 32, 40))
        lz.hl(x - 2, al + 5, 16, HIERRO[2])
    for x in (px - 34, px + 64): farol_pared(lz, x, al + 10)
    esc = letrero11(lz, 0, al + 50 - 4, 60, 12, 'sello', 'Ayuntamiento', centro=W // 2) if False else None
    for xx in (8, W - 18): maceta(lz, xx, H - 17)
    # escalones
    for k in range(3):
        ww = 44 + k * 8
        lz.r(px + 18 - ww // 2, H - 6 + k * 2, ww, 2, MURO[4] if k % 2 == 0 else MURO[3])
    lz.contorno(); return lz
guardar('ayto', ayuntamiento(), casillas=ED['ayto']['w'])

def empaquetadora():
    """Nave abierta de la lámina: teja roja, postes, letrero con naranjas, estanterías y faroles dentro,
    cajas de naranjas, limones y manzanas delante."""
    e = ED['empaq']; W = e['w'] * T; H = H_ED
    lz = L(W, H)
    # fondo oscuro de la nave
    lz.r(2, ALERO - 2, W - 4, H - ALERO - 4, (58, 40, 30))
    for x in range(8, W - 8, 34):
        lz.r(x, ALERO + 6, 26, 30, MAD[2]); lz.r(x + 1, ALERO + 7, 24, 28, (74, 52, 38))
        for k, yy in enumerate((ALERO + 14, ALERO + 24, ALERO + 34)):
            lz.hl(x + 1, yy, 24, MAD[4])
            for xx in range(x + 3, x + 22, 5): lz.r(xx, yy - 5, 3, 5, [(200, 214, 214), (180, 150, 90), (160, 190, 120)][(xx + k) % 3])
    for x in (30, W - 40): farol_pared(lz, x, ALERO + 6)
    # postes y viga
    for x in [0] + list(range(46, W - 40, 46)) + [W - 6]:
        lz.r(x, ALERO - 4, 6, H - ALERO, MAD[3]); lz.vl(x, ALERO - 4, H - ALERO, MAD[4]); lz.vl(x + 5, ALERO - 4, H - ALERO, MAD[1])
    lz.r(0, ALERO - 4, W, 5, MAD[3]); lz.hl(0, ALERO - 4, W, MAD[5]); lz.hl(0, ALERO, W, MAD[1])
    tejado(lz, 0, TECHO + 2, W, ALERO - TECHO - 4, TEJA_R, 977)
    # frontón con el letrero de las naranjas
    cx = W // 2
    for j in range(16):
        ww = 70 - j * 4
        if ww <= 4: break
        lz.r(cx - ww // 2, ALERO - 6 - j, ww, 1, MAD[3] if j % 3 else MAD[2])
    lz.r(cx - 16, ALERO - 18, 32, 16, O); lz.r(cx - 15, ALERO - 17, 30, 14, (220, 200, 160)); lz.hl(cx - 15, ALERO - 17, 30, (240, 226, 190))
    for (x, y) in ((cx - 7, ALERO - 10), (cx, ALERO - 11), (cx + 7, ALERO - 10)): fruta(lz, x, y, NARANJA, 3)
    lz.r(cx - 2, ALERO - 16, 4, 2, HOJA[4])
    # suelo de la nave y cajas delante
    for x in range(2, W - 2):
        lz.p(x, H - 4, MURO[3]); lz.p(x, H - 3, MURO[2]); lz.p(x, H - 2, MURO[1])
    lz.hl(0, H - 1, W, O)
    for (x, fr) in ((10, NARANJA), (32, LIMON), (W - 52, MANZANA), (W - 30, NARANJA)):
        c = caja(fr); lz.pegar(c, x, H - 20)
    c = caja(NARANJA); lz.pegar(c, 18, H - 32)
    lz.contorno(); return lz
guardar('empaq', empaquetadora(), casillas=ED['empaq']['w'], puerta=ED['empaq']['puerta'])

def vivero():
    """Invernadero: armazón de madera clara, paneles de cristal con reflejos y plantones dentro."""
    e = ED['vivero']; W = e['w'] * T; H = H_ED
    lz = L(W, H)
    # tejado de cristal a dos aguas visto desde arriba
    for y in range(TECHO + 4, ALERO):
        for x in range(1, W - 1):
            t = (y - TECHO - 4) / (ALERO - TECHO - 4)
            c = VIDRIO[3] if (x + y * 2) % 37 < 2 else VIDRIO[2] if t < 0.5 else VIDRIO[1]
            if (x - y) % 47 in (0, 1): c = VIDRIO[4]
            lz.p(x, y, c)
    for x in range(0, W, 16): lz.r(x, TECHO + 4, 2, ALERO - TECHO - 4, (226, 218, 200)); lz.vl(x + 1, TECHO + 4, ALERO - TECHO - 4, MAD[3])
    for y in (TECHO + 4, (TECHO + ALERO) // 2, ALERO - 2): lz.r(0, y, W, 2, (226, 218, 200)); lz.hl(0, y + 1, W, MAD[3])
    # pared de cristal con plantas dentro
    for y in range(ALERO, H - 8):
        for x in range(1, W - 1):
            lz.p(x, y, VIDRIO[1] if (x * 2 + y) % 29 > 3 else VIDRIO[3])
    r = np.random.default_rng(55)
    for _ in range(40):
        x, y = int(r.integers(6, W - 6)), int(r.integers(ALERO + 8, H - 14))
        disco(lz, x, y, r.uniform(2.5, 5), HOJA)
    for x in range(4, W - 4, 9): lz.r(x, H - 17, 6, 5, (60, 52, 50)); lz.hl(x, H - 17, 6, (90, 80, 76))
    for y in range(ALERO, H - 8):
        for x in range(1, W - 1):
            if (x - y) % 53 in (0, 1) and lz.a[y, x, 3]: lz.p(x, y, VIDRIO[4])
    for x in range(0, W, 20): lz.r(x, ALERO, 3, H - ALERO - 6, (226, 218, 200)); lz.vl(x + 2, ALERO, H - ALERO - 6, MAD[3])
    lz.r(0, ALERO + 22, W, 2, (226, 218, 200))
    # puerta de cristal
    px = e['puerta'] * T + 2
    lz.r(px - 1, H - 40, 18, 34, (226, 218, 200)); lz.r(px + 1, H - 38, 14, 31, VIDRIO[2]); lz.vl(px + 8, H - 38, 31, (226, 218, 200))
    lz.p(px + 11, H - 22, (200, 160, 80))
    # zócalo de ladrillo
    for x in range(1, W - 1):
        for y in range(H - 7, H - 1):
            lz.p(x, y, (150, 70, 50) if (x + (y // 3) * 4) % 8 == 7 or y % 3 == 0 else (186, 92, 64))
    lz.hl(0, H - 1, W, O)
    esc = letrero11(lz, 0, ALERO + 4, 60, 13, 'brote', 'Vivero', centro=W // 2)
    for xx in (6, W - 16): maceta(lz, xx, H - 17)
    lz.contorno(); return lz, esc
lz, esc = vivero(); guardar('vivero', lz, esc, casillas=ED['vivero']['w'], puerta=ED['vivero']['puerta'])

def estacion():
    e = ED['estacion']; W = e['w'] * T
    lz = base_casa(W, H_ED, MUROS[2], 991, vigas=True)
    tablas(lz, 5, ALERO + 4, W - 10, H_ED - ALERO - 12, MAD); lz.sombrear(5, ALERO + 4, W - 10, 3, 0.7)
    zocalo(lz, W, H_ED)
    puerta11(lz, e['puerta'] * T + 2, H_ED - 40)
    ventana(lz, 4 * T + 3, ALERO + 16, 16, 14, True, False, False)
    esc = letrero11(lz, 0, ALERO + 1, 60, 13, 'tren', 'Distrito 11', centro=W // 2)
    for j in range(-5, 6):
        for i in range(-5, 6):
            d = math.hypot(i, j)
            if d <= 5: lz.p(W - 14 + i, ALERO + 20 + j, O if d > 4 else (240, 232, 210))
    lz.vl(W - 14, ALERO + 17, 3, O); lz.hl(W - 14, ALERO + 20, 3, O)
    lz.contorno(); return lz, esc
lz, esc = estacion(); guardar('estacion', lz, esc, casillas=ED['estacion']['w'], puerta=ED['estacion']['puerta'])

def puesto(sem, frutas):
    """Puesto del mercado (3 casillas): toldo a rayas rojo y crema con festón, postes, mostrador con cajas.
    Queda hueco en medio para quien vende (se dibuja detrás)."""
    W, H = 3 * T, 70
    lz = L(W, H)
    for x in (1, W - 5): lz.r(x, 12, 4, H - 12, MAD[3]); lz.vl(x, 12, H - 12, MAD[4]); lz.vl(x + 3, 12, H - 12, MAD[1])
    toldo_rayas(lz, 0, 4, W, 12, TOLDO_R, TOLDO_C)
    for x in range(0, W, 6):                                                    # festón
        c = TOLDO_R if (x // 6) % 2 == 0 else TOLDO_C
        lz.r(x + 1, 17, 4, 2, osc2(c, 0.9)); lz.p(x + 2, 19, osc2(c, 0.8)); lz.p(x + 3, 19, osc2(c, 0.8))
    lz.r(0, 0, W, 5, TOLDO_R); lz.hl(0, 0, W, O); lz.hl(0, 1, W, osc2(TOLDO_R, 1.2))
    # mostrador con cajas de fruta
    my = H - 26
    lz.r(2, my + 8, W - 4, H - my - 9, MAD[3]); lz.hl(2, my + 8, W - 4, MAD[5])
    for y in range(my + 12, H - 2, 4): lz.hl(2, y, W - 4, MAD[2])
    for k, fr in enumerate(frutas):
        lz.pegar(caja(fr, 18, 14), 3 + k * 19, my)
    lz.hl(0, H - 1, W, O)
    lz.contorno(); return lz
for k, fr in enumerate([(NARANJA, LIMON, NARANJA), (MANZANA, NARANJA, LIMON), (LIMON, MANZANA, NARANJA)]):
    guardar(f'puesto{k}', puesto(k, fr))
print('edificios', len(man))

#### INTERIORES

# =================================================================================================
# INTERIORES (filas 2 y 3): paredes de adobe con vigas y alero de teja, de tablas y de cristal;
# suelos de barro cocido, tablas y piedra; muebles de la lámina
# =================================================================================================
def pared11(tipo, sem):
    W, H = 60, 60; lz = L(W, H, envolver=True)
    g = np.random.default_rng(sem)
    if tipo == 'adobe':
        lz.r(0, 0, W, H, ADOBE[3])
        for x in range(0, W, 4):
            for y in range(H): lz.p(x, y, ADOBE[2] if (y + x) % 9 else ADOBE[1])
            for y in range(H): lz.p(x + 1, y, ADOBE[4] if (y * 3 + x) % 7 else ADOBE[3])
        for _ in range(50): lz.r(int(g.integers(W)), int(g.integers(14, H)), 2, 1, ADOBE[1] if g.random() < 0.6 else ADOBE[5])
    elif tipo == 'tablas':
        for x in range(W):
            k = x % 6
            for y in range(H): lz.p(x, y, MAD[1] if k == 5 else MAD[4] if k == 0 else MAD[3] if (x // 6) % 2 else MAD[2])
        for _ in range(6): lz.p(int(g.integers(W)), int(g.integers(16, H - 10)), MAD[0])
    else:   # cristal del invernadero: paneles con el huerto detrás
        for y in range(H):
            for x in range(W):
                c = VIDRIO[2] if y < 30 else VIDRIO[1]
                if (x - y) % 41 in (0, 1): c = VIDRIO[4]
                lz.p(x, y, c)
        for _ in range(16): disco(lz, g.uniform(0, W), g.uniform(24, 44), g.uniform(3, 6), HOJA)
        for x in range(0, W, 20): lz.r(x, 0, 3, H, (226, 218, 200)); lz.vl(x + 2, 0, H, MAD[3])
        for y in (14, 36): lz.r(0, y, W, 2, (226, 218, 200)); lz.hl(0, y + 1, W, MAD[3])
    if tipo != 'cristal':
        # poste con tornapuntas cada 3 casillas, viga y alero de teja arriba, rodapié de tablas
        lz.r(28, 6, 5, H, MAD[2]); lz.vl(28, 6, H, MAD[4]); lz.vl(32, 6, H, MAD[1])
        for k in range(8):
            lz.r(20 + k, 13 - k, 2, 2, MAD[3]); lz.r(39 - k, 13 - k, 2, 2, MAD[3])
        lz.r(0, 6, W, 5, MAD[2]); lz.hl(0, 6, W, MAD[4]); lz.hl(0, 10, W, MAD[0])
        tablas(lz, 0, H - 12, W, 11, MAD); lz.hl(0, H - 13, W, MAD[5]); lz.hl(0, H - 1, W, O)
    for x in range(0, W, 6):                                                    # alero de teja curva
        for j in range(6):
            for i in range(6):
                c = TEJA_R[1] if (j == 5 or i == 5) else TEJA_R[4] if j == 0 else TEJA_R[3]
                lz.p(x + i, j, c)
    lz.hl(0, 0, W, O)
    lz.sombrear(0, 0, W, 12, 0.8)
    return lz
for t in ('adobe', 'tablas', 'cristal'): guardar(f'in_pared_{t}', pared11(t, 21 + len(t)), textura=True)

def lado11(tipo):
    lz = L(8, 20)
    c = MAD if tipo != 'cristal' else [(120, 116, 104), (160, 156, 140), (190, 186, 170), (210, 204, 186), (226, 218, 200), (240, 236, 224)]
    lz.r(0, 0, 8, 20, c[2]); lz.vl(0, 0, 20, O); lz.vl(7, 0, 20, O); lz.vl(1, 0, 20, c[4]); lz.vl(6, 0, 20, c[1])
    for y in (0, 10): lz.hl(1, y, 6, c[1])
    return lz
for t in ('adobe', 'tablas', 'cristal'): guardar(f'in_lado_{t}', lado11(t), textura=True)

def suelo11(tipo, lado=64):
    lz = L(lado, lado, envolver=True); g = np.random.default_rng(len(tipo) * 31)
    if tipo == 'barro':
        BAR = [(96, 50, 34), (142, 76, 50), (170, 96, 62), (186, 110, 72), (200, 126, 84), (216, 146, 100)]
        for n, y in enumerate(range(0, lado, 8)):
            x = -(n % 2) * 8
            while x < lado + 16:
                b = int(g.choice([2, 3, 3, 4]))
                lz.r(x, y, 16, 8, BAR[b]); lz.hl(x, y, 16, BAR[min(5, b + 1)]); lz.hl(x, y + 7, 16, BAR[0]); lz.vl(x, y, 8, BAR[0])
                lz.p(x + 3, y + 3, BAR[b - 1]); lz.p(x + 11, y + 5, BAR[min(5, b + 1)])
                x += 16
    elif tipo == 'tablas':
        for n, y in enumerate(range(0, lado, 6)):
            x = -(n * 23) % 32
            while x < lado + 32:
                ww = int(g.integers(20, 34)); b = int(g.integers(2, 5))
                lz.r(x, y, ww, 6, MAD[b]); lz.hl(x, y, ww, MAD[min(5, b + 1)]); lz.hl(x, y + 5, ww, MAD[0]); lz.vl(x, y, 6, MAD[0])
                lz.p(x + 2, y + 2, MAD[1]); lz.p(x + ww - 3, y + 2, MAD[1])
                x += ww
    elif tipo == 'piedra':
        PI = [(96, 90, 84), (140, 132, 122), (170, 162, 150), (184, 176, 164), (198, 190, 178), (214, 208, 196)]
        for n, y in enumerate(range(0, lado, 10)):
            x = -(n % 2) * 7
            while x < lado + 16:
                ww = int(g.integers(10, 16)); b = int(g.choice([2, 3, 3, 4]))
                lz.r(x, y, ww, 10, PI[b]); lz.hl(x, y, ww, PI[min(5, b + 1)]); lz.hl(x, y + 9, ww, PI[0]); lz.vl(x, y, 10, PI[0])
                if g.random() < 0.3: lz.p(x + 4, y + 5, (110, 130, 70))
                x += ww
    else:   # ladrillo del invernadero
        for n, y in enumerate(range(0, lado, 5)):
            x = -(n % 2) * 5
            while x < lado + 10:
                b = (150, 80, 60) if (x + y) % 3 else (170, 96, 70)
                lz.r(x, y, 10, 5, b); lz.hl(x, y, 10, osc2(b, 1.15)); lz.hl(x, y + 4, 10, osc2(b, 0.7)); lz.vl(x, y, 5, osc2(b, 0.7))
                x += 10
        for _ in range(40): lz.p(int(g.integers(lado)), int(g.integers(lado)), HOJA[3])
    return lz
for t in ('barro', 'tablas', 'piedra', 'ladrillo'): guardar(f'in_suelo_{t}', suelo11(t), textura=True)

def ventana11():
    """Ventana de la lámina con cortinas verdes recogidas y el huerto al otro lado."""
    lz = L(30, 26)
    lz.r(5, 1, 20, 21, O); lz.r(6, 2, 18, 19, MAD[3]); lz.hl(6, 2, 18, MAD[5])
    for (px_, py_) in [(7, 3), (15, 3), (7, 12), (15, 12)]:
        for j in range(8):
            c = (150, 196, 210) if j < 2 else (120, 176, 150) if j < 5 else (86, 140, 70)
            lz.hl(px_, py_ + j, 8, c)
        lz.p(px_ + 1, py_ + 1, (240, 246, 240))
    for x0 in (1, 23):
        for y in range(0, 22):
            ww = 6 - (2 if 10 < y < 14 else 0)
            for i in range(ww): lz.p(x0 + (i if x0 == 1 else 6 - ww + i), y, POST[2] if i % 2 else POST[3])
        lz.r(x0 + 1, 11, 4, 2, OCRE[4])
    lz.r(0, 0, 30, 2, MAD[2]); lz.hl(0, 0, 30, MAD[4])
    lz.r(4, 21, 22, 3, ADOBE[4]); lz.hl(4, 23, 22, O)
    return lz
guardar('in_ventana', ventana11())

def cama11(manta, ancho=20):
    lz = L(ancho, 46)
    lz.r(1, 2, ancho - 2, 43, MAD[2]); lz.r(1, 0, ancho - 2, 7, MAD[3]); lz.hl(1, 0, ancho - 2, MAD[5])
    for x in (1, ancho - 3): lz.r(x, 0, 2, 46, MAD[3])
    lz.r(3, 7, ancho - 6, 8, (236, 232, 224)); lz.hl(3, 7, ancho - 6, (252, 250, 244)); lz.r(4, 9, ancho - 8, 4, (210, 206, 210))
    for y in range(15, 42):
        for x in range(2, ancho - 2):
            c = manta[2] if ((x // 3) + (y // 3)) % 2 else manta[3]
            if x % 6 == 0 or y % 6 == 0: c = manta[1]
            lz.p(x, y, c)
    lz.hl(2, 15, ancho - 4, manta[4]); lz.hl(2, 41, ancho - 4, manta[0])
    lz.contorno(); return lz
guardar('in_cama_verde', cama11([(30, 60, 36), (52, 96, 56), (76, 128, 72), (96, 148, 86), (140, 180, 120)]))
guardar('in_cama_rosa', cama11([(130, 70, 80), (190, 110, 120), (220, 150, 156), (236, 186, 186), (250, 220, 214)], 40))

def alfombra11():
    lz = L(60, 40)
    R = [(110, 30, 34), (160, 46, 46), (196, 70, 60), (230, 150, 130), (244, 214, 190)]
    lz.r(2, 0, 56, 40, R[1]); lz.r(5, 3, 50, 34, R[2])
    for y in range(6, 34, 4):
        for x in range(8, 52, 4):
            if (x + y) % 8 == 2: lz.r(x, y, 2, 2, R[3])
    lz.r(8, 6, 44, 1, R[4]); lz.r(8, 33, 44, 1, R[4]); lz.r(8, 6, 1, 28, R[4]); lz.r(51, 6, 1, 28, R[4])
    for y in range(0, 40, 2): lz.p(0, y, R[4]); lz.p(1, y, R[3]); lz.p(58, y, R[3]); lz.p(59, y, R[4])
    return lz
guardar('in_alfombra', alfombra11())

def estanteria11(contenido='libros', ancho=18):
    lz = L(ancho, 50)
    lz.r(0, 0, ancho, 50, MAD[2]); lz.r(1, 1, ancho - 2, 48, MAD[1])
    for k, y in enumerate((10, 20, 30)):
        lz.r(1, y, ancho - 2, 2, MAD[4])
        x = 2
        while x < ancho - 3:
            if contenido == 'libros':
                c = [(150, 50, 44), (60, 90, 120), (200, 170, 80), (70, 110, 60), (120, 70, 110)][(x + k) % 5]
                hh = 6 + (x % 3); lz.r(x, y - hh, 2, hh, c); lz.p(x, y - hh, osc2(c, 1.3)); x += 2
            else:
                c = [(200, 214, 214), (176, 150, 90), (150, 180, 110), (190, 90, 60)][(x + k) % 4]
                lz.r(x, y - 6, 3, 6, c); lz.hl(x, y - 6, 3, (230, 230, 220)); x += 4
    lz.r(1, 33, ancho - 2, 16, MAD[3]); lz.hl(1, 41, ancho - 2, MAD[1])
    for y in (36, 44): lz.r(ancho // 2 - 1, y, 2, 1, (210, 180, 100))
    lz.contorno(); return lz
guardar('in_estanteria', estanteria11())
guardar('in_estante_tarros', estanteria11('tarros'))

def mesa11(ancho=40, carga=None):
    lz = L(ancho, 26)
    lz.r(0, 6, ancho, 7, MAD[4]); lz.hl(0, 6, ancho, MAD[5]); lz.hl(0, 12, ancho, MAD[1])
    for x in (2, ancho - 5): lz.r(x, 13, 3, 12, MAD[2]); lz.vl(x, 13, 12, MAD[3])
    if carga == 'naranjas':
        lz.r(ancho // 2 - 8, 4, 16, 10, (240, 236, 222)); lz.vl(ancho // 2 - 8, 4, 18, (220, 214, 200))
        for x in range(ancho // 2 - 8, ancho // 2 + 8): lz.p(x, 22, (240, 236, 222)); lz.p(x, 23, (220, 214, 200) if x % 2 else (240, 236, 222))
        lz.r(ancho // 2 - 7, 3, 14, 4, (170, 170, 176)); lz.hl(ancho // 2 - 7, 6, 14, (120, 120, 126))
        for (x, y) in [(-4, 1), (0, 0), (4, 1), (-2, -2), (2, -2)]: fruta(lz, ancho // 2 + x, 2 + y, NARANJA, 2)
        lz.r(4, 3, 5, 3, (236, 150, 150)); lz.r(ancho - 9, 3, 5, 3, (236, 180, 170))
    elif carga == 'tetera':
        lz.r(6, 1, 7, 6, (150, 80, 50)); lz.p(13, 3, (150, 80, 50)); lz.r(18, 3, 4, 4, (230, 226, 214)); lz.r(25, 3, 4, 4, (230, 226, 214))
    lz.contorno(); return lz
guardar('in_mesa', mesa11(40, 'tetera'))
guardar('in_mesa_naranjas', mesa11(40, 'naranjas'))

def planta11():
    lz = L(22, 30)
    lz.r(4, 18, 14, 11, (176, 92, 58)); lz.hl(4, 18, 14, (214, 130, 84)); lz.r(3, 17, 16, 3, (196, 108, 70)); lz.hl(5, 28, 12, (120, 60, 40))
    for (x, y, r) in [(11, 9, 5), (6, 12, 4), (16, 12, 4), (11, 4, 3.5), (5, 6, 3), (17, 6, 3)]: disco(lz, x, y, r, HOJA)
    for (x, y) in [(9, 6), (14, 10), (7, 13)]: lz.p(x, y, NARANJA[3])
    lz.contorno(); return lz
guardar('in_planta', planta11())

def arcon11():
    lz = L(22, 18)
    lz.r(1, 3, 20, 14, MAD[3]); lz.r(1, 1, 20, 5, MAD[4]); lz.hl(1, 1, 20, MAD[5])
    for x in (4, 16): lz.r(x, 1, 2, 16, HIERRO[2])
    lz.r(10, 6, 3, 3, (210, 180, 90))
    lz.contorno(); return lz
guardar('in_arcon', arcon11())

def mapa11():
    lz = L(36, 26)
    lz.r(0, 0, 36, 26, MAD[2]); lz.r(2, 2, 32, 22, (226, 212, 172))
    for _ in range(9):
        x, y = np.random.randint(5, 31), np.random.randint(5, 21)
        disco(lz, x, y, 2.5, HOJA)
    linea(lz, 4, 18, 30, 8, (120, 160, 190), 1); lz.r(8, 6, 3, 3, (200, 60, 50))
    lz.hl(0, 0, 36, MAD[4]); lz.contorno(); return lz
np.random.seed(5); guardar('in_mapa', mapa11())

def farol11():
    lz = L(12, 18)
    lz.r(5, 0, 2, 4, HIERRO[2]); lz.r(1, 3, 10, 2, HIERRO[2])
    lz.r(2, 5, 8, 10, HIERRO[1]); lz.r(3, 6, 6, 8, LUZ[3]); lz.r(4, 7, 2, 3, LUZ[4]); lz.hl(3, 13, 6, LUZ[1]); lz.r(4, 15, 4, 2, HIERRO[2])
    lz.luces.append((6, 10, 46))
    lz.contorno(); return lz
guardar('in_farol', farol11())

def sombrero11():
    lz = L(22, 16)
    for j in range(-6, 7):
        for i in range(-10, 11):
            if (i / 10) ** 2 + (j / 6) ** 2 <= 1: lz.p(11 + i, 8 + j, OCRE[4] if (i + j) % 3 else OCRE[3])
    for j in range(-3, 4):
        for i in range(-5, 6):
            if (i / 5) ** 2 + (j / 3) ** 2 <= 1: lz.p(11 + i, 7 + j, OCRE[5] if j < 0 else OCRE[3])
    lz.hl(6, 9, 10, (150, 60, 40)); lz.p(11, 0, HIERRO[2])
    lz.contorno(); return lz
guardar('in_sombrero', sombrero11())

def hamaca11():
    lz = L(62, 40)
    for x in (1, 57): lz.r(x, 0, 4, 40, MAD[3]); lz.vl(x, 0, 40, MAD[4]); lz.vl(x + 3, 0, 40, MAD[1])
    for i in range(5, 57):
        t = (i - 5) / 52; y = int(10 + math.sin(t * math.pi) * 14)
        for j in range(y - 3, y + 3):
            lz.p(i, j, (226, 196, 140) if (i + j) % 4 else (200, 168, 110))
        lz.p(i, y + 3, (170, 140, 90))
    for i in range(6, 56, 3): lz.vl(i, int(10 + math.sin((i - 5) / 52 * math.pi) * 14) + 3, 3, (226, 196, 140))
    linea(lz, 5, 6, 10, 9, (150, 120, 80), 1); linea(lz, 57, 6, 52, 9, (150, 120, 80), 1)
    lz.contorno(); return lz
guardar('in_hamaca', hamaca11())

def tablero(ancho, alto, dibujo):
    lz = L(ancho, alto)
    lz.r(0, 0, ancho, alto, MAD[2]); lz.r(2, 2, ancho - 4, alto - 4, (236, 224, 196)); lz.hl(0, 0, ancho, MAD[4])
    if dibujo == 'huertos':
        for gx in range(4, ancho - 6, 12):
            for gy in range(4, alto - 6, 10):
                lz.r(gx, gy, 10, 8, (170, 196, 120)); lz.hl(gx, gy + 7, 10, (120, 150, 80))
                disco(lz, gx + 5, gy + 4, 2.5, HOJA)
        linea(lz, 3, alto // 2, ancho - 4, alto // 2, (110, 160, 200), 1)
    elif dibujo == 'arbol':
        m = ancho // 2
        lz.r(m - 26, 18, 4, 12, MAD[3])
        for (x, y, r) in [(m - 24, 12, 7), (m - 30, 15, 5), (m - 18, 15, 5), (m - 24, 7, 5)]: disco(lz, x, y, r, HOJA)
        lz.vl(m, 4, alto - 8, (150, 140, 120))
        linea(lz, m + 16, 30, m + 16, 14, MAD[3], 2); linea(lz, m + 16, 18, m + 8, 10, MAD[3], 1); linea(lz, m + 16, 16, m + 26, 8, MAD[3], 1); linea(lz, m + 20, 13, m + 24, 16, MAD[3], 1)
        linea(lz, m - 12, 26, m - 9, 29, (60, 150, 60), 1); linea(lz, m - 9, 29, m - 4, 22, (60, 150, 60), 1)
        linea(lz, m + 26, 24, m + 32, 30, (200, 50, 50), 1); linea(lz, m + 32, 24, m + 26, 30, (200, 50, 50), 1)
    elif dibujo == 'cruz':
        lz.r(ancho // 2 - 3, 6, 6, 16, (200, 40, 40)); lz.r(ancho // 2 - 8, 11, 16, 6, (200, 40, 40))
    elif dibujo == 'brote':
        lz.vl(ancho // 2, 6, 10, HOJA[3]); lz.r(ancho // 2 - 7, 5, 7, 5, HOJA[5]); lz.r(ancho // 2 + 1, 4, 7, 5, HOJA[5]); lz.hl(ancho // 2 - 7, 5, 5, HOJA[6])
    elif dibujo == 'lista':
        for y in range(5, alto - 4, 3): lz.hl(4, y, ancho - 8, (110, 100, 90)); lz.p(3, y, (60, 140, 60))
    lz.contorno(); return lz
guardar('in_tablero_huertos', tablero(76, 34, 'huertos'))
guardar('in_pizarra_arbol', tablero(76, 38, 'arbol'))
guardar('in_cruz', tablero(30, 28, 'cruz'))
guardar('in_letrero_brote', tablero(34, 20, 'brote'))
guardar('in_lista', tablero(16, 26, 'lista'))

def escritorio11():
    lz = L(80, 30)
    lz.r(0, 6, 80, 24, MAD[3]); lz.r(0, 6, 80, 5, MAD[4]); lz.hl(0, 6, 80, MAD[5])
    for x in range(4, 76, 12): lz.vl(x, 12, 17, MAD[2])
    lz.r(30, 1, 20, 7, (240, 234, 216)); lz.vl(40, 1, 7, (170, 160, 140)); lz.hl(31, 3, 7, (120, 110, 100)); lz.hl(42, 3, 7, (120, 110, 100))
    lz.r(8, 2, 12, 5, (236, 228, 206)); lz.r(10, 0, 10, 3, (226, 216, 190))
    lz.r(60, 2, 4, 5, (40, 40, 60)); linea(lz, 64, 0, 67, -3, (240, 240, 240), 1)
    lz.contorno(); return lz
guardar('in_escritorio', escritorio11())

def banco_escuela():
    lz = L(60, 16)
    lz.r(0, 3, 60, 5, MAD[4]); lz.hl(0, 3, 60, MAD[5]); lz.hl(0, 7, 60, MAD[1])
    for x in (3, 28, 53): lz.r(x, 8, 4, 8, MAD[2])
    lz.contorno(); return lz
guardar('in_banco_escuela', banco_escuela())

def mesa_enfermera():
    lz = L(60, 30)
    lz.r(0, 8, 60, 20, (240, 238, 232)); lz.hl(0, 8, 60, (252, 252, 248))
    for x in range(0, 60, 5): lz.vl(x, 12, 16, (220, 218, 212))
    lz.hl(0, 27, 60, (190, 188, 180))
    for (x, c) in ((6, (110, 150, 170)), (14, (200, 214, 214)), (44, (170, 200, 190))):
        lz.r(x, 0, 6, 9, c); lz.hl(x, 0, 6, (240, 240, 236))
    lz.r(24, 2, 10, 7, (110, 140, 170)); lz.r(27, 4, 4, 2, (250, 250, 250))
    lz.contorno(); return lz
guardar('in_mesa_enfermera', mesa_enfermera())

def cortina11():
    lz = L(20, 48)
    lz.r(0, 0, 20, 3, MAD[2])
    for x in range(1, 19):
        for y in range(3, 46):
            lz.p(x, y, (240, 238, 232) if x % 4 else (214, 212, 204))
    lz.hl(1, 45, 18, (200, 196, 188))
    lz.contorno(); return lz
guardar('in_cortina', cortina11())

def camilla11():
    lz = L(40, 44)
    lz.r(1, 4, 38, 38, MAD[2]); lz.r(1, 0, 38, 6, MAD[3]); lz.hl(1, 0, 38, MAD[5])
    lz.r(3, 6, 34, 34, (244, 242, 238)); lz.r(5, 7, 30, 7, (226, 226, 230)); lz.hl(3, 20, 34, (214, 212, 206))
    lz.contorno(); return lz
guardar('in_camilla', camilla11())

def estante_latas():
    lz = L(60, 40)
    for y in (12, 26, 39):
        lz.r(0, y, 60, 2, MAD[4]); lz.hl(0, y + 1, 60, MAD[1])
    for k, y in enumerate((12, 26)):
        for x in range(3, 56, 9):
            if (x + k) % 2: lz.r(x, y - 9, 7, 9, (150, 156, 162)); lz.hl(x, y - 9, 7, (196, 200, 204)); lz.vl(x + 6, y - 9, 9, (110, 114, 120))
            else:
                lz.r(x, y - 6, 6, 6, (110, 150, 150)); lz.r(x + 6, y - 5, 3, 1, (110, 150, 150)); lz.r(x + 1, y - 8, 4, 2, (90, 120, 120))
    lz.contorno(); return lz
guardar('in_estante_latas', estante_latas())

def herramientas11():
    lz = L(60, 44)
    lz.r(0, 2, 60, 3, MAD[3]); lz.hl(0, 2, 60, MAD[5])
    for k, x in enumerate(range(6, 58, 12)):
        lz.r(x, 5, 2, 26, MAD[4]); lz.vl(x + 1, 5, 26, MAD[2])
        tipo = k % 4
        if tipo == 0:
            lz.r(x - 3, 31, 8, 9, HIERRO[3]); lz.hl(x - 3, 31, 8, HIERRO[4]); lz.hl(x - 2, 39, 6, HIERRO[2])
        elif tipo == 1:
            lz.r(x - 4, 31, 10, 2, HIERRO[3])
            for i in range(-4, 6, 3): lz.vl(x + i, 33, 7, HIERRO[3])
        elif tipo == 2:
            for i in range(-4, 6, 2): lz.vl(x + i, 31, 9, HIERRO[3])
            lz.hl(x - 4, 31, 10, HIERRO[2])
        else:
            for j in range(9): lz.r(x - 2 + j // 4, 31 + j, 5 - j // 3, 1, HIERRO[3])
    lz.contorno(); return lz
guardar('in_herramientas', herramientas11())

def mostrador11(ancho=100):
    lz = L(ancho, 30)
    lz.r(0, 6, ancho, 24, MAD[3]); lz.r(0, 6, ancho, 5, MAD[4]); lz.hl(0, 6, ancho, MAD[5])
    for x in range(0, ancho, 6): lz.vl(x, 12, 17, MAD[2])
    lz.hl(0, 29, ancho, MAD[1])
    for x in (ancho - 30, ancho - 22, ancho - 14):
        lz.r(x, 0, 6, 8, (214, 222, 214)); lz.hl(x, 0, 6, (190, 190, 180)); lz.r(x + 1, 3, 4, 4, (230, 200, 110) if x % 2 else (160, 190, 110))
    lz.r(10, 1, 14, 6, (210, 196, 160)); lz.r(14, 3, 6, 3, HOJA[4])
    lz.contorno(); return lz
guardar('in_mostrador', mostrador11())

def sacos11():
    lz = L(22, 22)
    for (x0, y0) in [(0, 6), (10, 7), (5, 0)]:
        for y in range(y0, y0 + 14):
            for x in range(x0 + 1, x0 + 11):
                k = (x - x0) / 11
                lz.p(x, y, (226, 214, 184) if k < 0.25 else (210, 196, 160) if k < 0.7 else (176, 160, 124))
        lz.hl(x0 + 3, y0, 6, (150, 136, 100)); lz.r(x0 + 4, y0 + 6, 4, 3, HOJA[4]); lz.p(x0 + 5, y0 + 5, HOJA[5])
    lz.contorno(); return lz
guardar('in_sacos', sacos11())

def macetas11():
    lz = L(22, 20)
    for (x, y) in [(1, 10), (8, 11), (15, 10), (5, 4), (12, 4)]:
        lz.r(x, y + 4, 6, 5, (50, 46, 46)); lz.hl(x, y + 4, 6, (86, 80, 78))
        disco(lz, x + 3, y + 1, 2.6, HOJA)
    lz.contorno(); return lz
guardar('in_macetas', macetas11())

def mesa_plantones():
    lz = L(60, 34)
    lz.r(0, 16, 60, 6, MAD[4]); lz.hl(0, 16, 60, MAD[5]); lz.hl(0, 21, 60, MAD[1])
    for x in (2, 54): lz.r(x, 22, 4, 12, MAD[2])
    lz.r(4, 28, 52, 2, MAD[3])
    for x in range(3, 56, 9):
        lz.r(x, 10, 7, 7, (44, 42, 44)); lz.hl(x, 10, 7, (80, 76, 76))
        for (i, j, r) in ((3, 5, 2.8), (1, 3, 2.2), (5, 3, 2.2), (3, 1, 2)): disco(lz, x + i, j + 1, r, HOJA)
    lz.contorno(); return lz
guardar('in_mesa_plantones', mesa_plantones())

def cinta():
    """Cinta de la empaquetadora: banda gris sobre rodillos, patas de hierro y cajas en marcha."""
    lz = L(180, 30)
    lz.r(0, 10, 180, 8, GRIS[2]); lz.hl(0, 10, 180, GRIS[4]); lz.hl(0, 17, 180, GRIS[0])
    for x in range(0, 180, 6): lz.vl(x, 11, 6, GRIS[1])
    lz.r(0, 18, 180, 3, GRIS[1])
    for x in range(4, 180, 30): lz.r(x, 21, 3, 9, HIERRO[2]); lz.vl(x, 21, 9, HIERRO[3])
    for k, x in enumerate(range(10, 170, 36)):
        lz.pegar(caja([NARANJA, MANZANA, LIMON][k % 3], 18, 14), x, 0)
    lz.contorno(); return lz
guardar('in_cinta', cinta())

def cajas_pila():
    lz = L(22, 30)
    lz.pegar(caja(NARANJA, 20, 14, False), 1, 15)
    lz.pegar(caja(NARANJA, 20, 16), 1, 2)
    return lz
guardar('in_cajas', cajas_pila())
print('interiores', len(man))

# =================================================================================================
# FILA 4: capas de las viñetas de trabajo a la resolución del A1 (48x64)
# =================================================================================================
def capa_cosechar(k):
    lz = L(48, 64)
    pos = [(26, 44), (32, 30), (35, 22), (30, 40)][k]
    if k in (1, 2):
        linea(lz, 24, 40, pos[0] - 2, pos[1] + 2, (226, 190, 156), 2)
    fruta(lz, pos[0], pos[1], NARANJA, 2)
    if k == 2:
        for (ox, oy) in [(5, -3), (6, 1), (-2, -5)]: lz.p(pos[0] + ox, pos[1] + oy, LUZ[4])
    return lz
for k in range(4): guardar1(f'acc_cosechar{k}', capa_cosechar(k))

def capa_girar(k):
    lz = L(48, 64)
    cx, cy, rr = 38, 42, 7
    for j in range(-rr, rr + 1):
        for i in range(-rr, rr + 1):
            d = math.hypot(i, j)
            if rr - 1.5 <= d <= rr: lz.p(cx + i, cy + j, MAD[4] if j < 0 else MAD[2])
    for a in range(k * 15, 360 + k * 15, 60):
        linea(lz, cx, cy, cx + math.cos(math.radians(a)) * (rr - 1), cy + math.sin(math.radians(a)) * (rr - 1), MAD[3], 1)
    lz.r(cx - 1, cy - 1, 3, 3, HIERRO[3])
    a = math.radians(200 + k * 15)
    hx, hy = cx + math.cos(a) * rr, cy + math.sin(a) * rr
    lz.r(round(hx) - 1, round(hy) - 1, 3, 3, (226, 190, 156))
    lz.contorno()
    if k == 2:
        for (x, y) in [(30, 58), (36, 60), (42, 58)]: lz.r(x, y, 2, 1, AGUA[5])
    return lz
for k in range(4): guardar1(f'acc_girar{k}', capa_girar(k))

cerrar('d11')
