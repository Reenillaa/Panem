"""Arte del Distrito 12 a partir de la lámina MAPA-12 (referencia del propietario).

Uso: python3 -I scripts/py/arte_d12.py RUTA/Panem-para-Claude
Salida: public/arte/d12/*.png y public/arte/d12/manifiesto.json

Flujo reproducible:
- La lámina tiene un píxel de arte de ~2,2 px. Se reduce a esa rejilla (promedio por área),
  se cuantiza a una paleta común del 12 y se amplía x2 sin suavizar: 1 píxel de arte = 2 px de mundo.
- Tejados, mina, raíles, vagonetas, valla, bosque, hierba, suelo y trastos salen de la lámina.
- Las fachadas se redibujan con la paleta de la lámina para que la puerta quede por encima
  de la cabeza del A1 (requisito del prompt maestro), con ventanas iluminadas como en la lámina.
"""
import json, sys, os
from PIL import Image, ImageFilter
import numpy as np

REF = sys.argv[1] if len(sys.argv) > 1 else '../ref/Panem-para-Claude'
OUT = 'public/arte/d12'
os.makedirs(OUT, exist_ok=True)
ART = 2.2          # px de lámina por píxel de arte
TILE_ART = 20      # una casilla (40 px de mundo) = 20 píxeles de arte

mapa = Image.open(f'{REF}/01-Primer-capitulo/MAPA-12.png').convert('RGB')

# ---------------------------------------------------------------- paleta común
def paleta_de(im, n=32):
    return im.resize((im.width // 3, im.height // 3), Image.BOX).quantize(n, method=Image.Quantize.MEDIANCUT)

def paleta_por_zonas():
    """Paleta común del 12 (40 colores): 26 para pizarra, piedra, suelo y madera de la Veta y
    14 para bosque y pradera, así los grises del tejado no caen en verdes o amarillos."""
    veta = paleta_de(mapa.crop((170, 240, 1536, 1024)), 26).getpalette()[:26 * 3]
    verde = paleta_de(mapa.crop((0, 0, 1536, 240)), 14).getpalette()[:14 * 3]
    luz = [246, 178, 62, 255, 214, 120, 196, 120, 40, 120, 70, 30]   # ventanas encendidas de la lámina
    pal = Image.new('P', (1, 1)); pal.putpalette(veta + verde + luz + [0, 0, 0] * (256 - 44))
    return pal

PAL = paleta_por_zonas()

def a_arte(im, w=None, h=None):
    """Lámina -> rejilla de arte (promedio por área) -> paleta del 12."""
    w = w or max(1, round(im.width / ART)); h = h or max(1, round(im.height / ART))
    r = im.convert('RGB').resize((w, h), Image.BOX)
    q = r.quantize(palette=PAL, dither=Image.Dither.NONE)
    limpio = Image.fromarray(limpiar_huerfanos(np.asarray(q)).astype(np.uint8), 'P')
    limpio.putpalette(q.getpalette())
    return limpio.convert('RGB')

def limpiar_huerfanos(idx, pasadas=2):
    """Pixel art limpio (pixel-art-studio): un píxel distinto de sus 4 vecinos se une al color
    más frecuente de su vecindario 3x3. Quita el ruido de la lámina sin tocar contornos."""
    a = idx.copy()
    for _ in range(pasadas):
        p = np.pad(a, 1, mode='edge')
        n4 = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
        huerf = (n4 != a).all(0)
        if not huerf.any(): break
        v8 = np.stack([p[i:i + a.shape[0], j:j + a.shape[1]] for i in range(3) for j in range(3) if (i, j) != (1, 1)])
        ys, xs = np.nonzero(huerf)
        for y, x in zip(ys, xs):
            vals, cnt = np.unique(v8[:, y, x], return_counts=True)
            a[y, x] = vals[cnt.argmax()]
    return a

def x2(im):
    return im.resize((im.width * 2, im.height * 2), Image.NEAREST)

manifiesto = {}
def guardar(nombre, im, **meta):
    im.save(f'{OUT}/{nombre}.png')
    manifiesto[nombre] = {'w': im.width, 'h': im.height, **meta}

# ---------------------------------------------------------------- recorte con fondo transparente
def sin_fondo(art, fondo_muestras, tol=26, lados='tblr', max_y=None):
    """Quita el fondo conectado con el borde si su color se parece al de las muestras."""
    a = np.asarray(art).astype(int)
    h, w, _ = a.shape
    cols = np.array(fondo_muestras)
    def es_fondo(px):
        return np.min(np.abs(cols - px).sum(1)) < tol * 3
    vis = np.zeros((h, w), bool); fondo = np.zeros((h, w), bool)
    pila = []
    if 't' in lados: pila += [(x, 0) for x in range(w)]
    if 'b' in lados: pila += [(x, h - 1) for x in range(w)]
    if 'l' in lados: pila += [(0, y) for y in range(h)]
    if 'r' in lados: pila += [(w - 1, y) for y in range(h)]
    while pila:
        x, y = pila.pop()
        if x < 0 or y < 0 or x >= w or y >= h or vis[y, x] or (max_y is not None and y >= max_y): continue
        vis[y, x] = True
        if not es_fondo(a[y, x]): continue
        fondo[y, x] = True
        pila += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    rgba = np.dstack([a, np.where(fondo, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')

def muestras(box, n=40):
    a = np.asarray(a_arte(mapa.crop(box))).reshape(-1, 3)
    idx = np.linspace(0, len(a) - 1, n).astype(int)
    return a[idx].tolist()

SUELO_GRAVA = muestras((692, 552, 806, 772))
SUELO_HIERBA = muestras((300, 205, 700, 235))

# ---------------------------------------------------------------- texturas de suelo (sin costuras por espejo)
def textura(box, nombre):
    t = a_arte(mapa.crop(box))
    w, h = t.size
    m = Image.new('RGB', (w * 2, h * 2))
    m.paste(t, (0, 0)); m.paste(t.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    m.paste(t.transpose(Image.FLIP_TOP_BOTTOM), (0, h)); m.paste(t.transpose(Image.ROTATE_180), (w, h))
    guardar(nombre, x2(m), textura=True)

def grava(box, nombre, lado=96, semilla=12):
    """Grava sin costuras con los colores y proporciones de la lámina: fondo dominante y
    motas/piedrecillas en grupos de 1-3 píxeles de arte, envolviendo los bordes."""
    t = np.asarray(a_arte(mapa.crop(box))).reshape(-1, 3)
    cols, cnt = np.unique(t, axis=0, return_counts=True)
    orden = np.argsort(-cnt); cols, cnt = cols[orden], cnt[orden]
    rng = np.random.default_rng(semilla)
    a = np.zeros((lado, lado, 3), np.uint8); a[:] = cols[0]
    total = lado * lado
    formas = [[(0, 0)], [(0, 0), (1, 0)], [(0, 0), (0, 1)], [(0, 0), (1, 0), (0, 1)], [(0, 0), (1, 0), (0, 1), (1, 1)]]
    for c, n in zip(cols[1:], cnt[1:]):
        pix = int(total * n / cnt.sum())
        while pix > 0:
            f = formas[rng.integers(len(formas))]; x, y = rng.integers(lado), rng.integers(lado)
            for dx, dy in f: a[(y + dy) % lado, (x + dx) % lado] = c
            pix -= len(f)
    guardar(nombre, x2(Image.fromarray(a, 'RGB')), textura=True)

grava((692, 552, 806, 772), 'suelo_grava')   # zona de la lámina sin el A1
textura((240, 212, 800, 238), 'suelo_hierba')
textura((300, 92, 700, 135), 'suelo_pradera')

# ---------------------------------------------------------------- bosque (franja superior) y valla
bosque = a_arte(mapa.crop((0, 0, 1536, 100)))
guardar('bosque', x2(bosque), repetirX=True)
valla = a_arte(mapa.crop((236, 138, 450, 208)))
guardar('valla', x2(sin_fondo(valla, SUELO_HIERBA, 9, 'tb')), repetirX=True)

# ---------------------------------------------------------------- mina, raíles, vagonetas y trastos
guardar('bocamina', x2(a_arte(mapa.crop((0, 96, 232, 300)))))
guardar('railes', x2(a_arte(mapa.crop((52, 560, 130, 780)))), repetirY=True)
for i, box in enumerate([(50, 470, 132, 552), (50, 798, 132, 886)]):
    guardar(f'vagoneta_via{i}', x2(a_arte(mapa.crop(box))))
guardar('vagoneta', x2(sin_fondo(a_arte(mapa.crop((133, 333, 190, 424))), SUELO_GRAVA, 8)))
for i, box in enumerate([(376, 416, 417, 454), (1013, 408, 1072, 454), (10, 888, 60, 958)]):
    guardar(f'cajas{i}', x2(sin_fondo(a_arte(mapa.crop(box)), SUELO_GRAVA, 8)))
for i, box in enumerate([(338, 903, 380, 957), (871, 903, 912, 957), (1301, 903, 1342, 957)]):
    guardar(f'barril{i}', x2(sin_fondo(a_arte(mapa.crop(box)), SUELO_GRAVA, 8)))

# ---------------------------------------------------------------- casas: tejado de la lámina + fachada redibujada
CASAS = [
    (192, 248, 394, 437), (415, 236, 687, 437), (810, 248, 1034, 437), (1055, 236, 1300, 437), (1323, 248, 1511, 437),
    (186, 535, 405, 705), (428, 537, 684, 705), (813, 537, 1041, 705), (1068, 535, 1287, 705), (1311, 537, 1511, 705),
    (178, 778, 348, 945), (357, 770, 553, 945), (572, 778, 671, 945), (712, 778, 887, 945), (898, 770, 1056, 945),
    (1082, 778, 1313, 945), (1328, 770, 1518, 945),
]

FACHADA_ART = 44   # 88 px de mundo: la puerta (36 de arte = 72 px) supera la cabeza del A1 (64 px)
PUERTA_W, PUERTA_H = 16, 36
VENT_W, VENT_H = 16, 11

# colores tomados de la lámina (piedra de fachada, juntas, madera, cristal iluminado)
C = {
    'junta': (38, 33, 30), 'piedra': (108, 98, 84), 'piedra_l': (132, 120, 102), 'piedra_o': (84, 76, 66),
    'alero': (24, 20, 19), 'madera': (78, 56, 40), 'madera_o': (54, 38, 28), 'madera_l': (102, 76, 54),
    'marco': (30, 24, 22), 'luz': (246, 178, 62), 'luz_l': (255, 214, 120), 'luz_o': (196, 120, 40), 'pomo': (190, 160, 90),
}

def fachada(w, puerta_x, ventanas, semilla):
    rng = np.random.default_rng(semilla)
    f = np.zeros((FACHADA_ART, w, 3), np.uint8)
    f[:] = C['junta']
    # hiladas de piedra irregulares
    y = 2
    while y < FACHADA_ART - 8:
        hh = int(rng.integers(4, 6)); x = -int(rng.integers(0, 8))
        while x < w:
            ww = int(rng.integers(7, 13))
            tono = C['piedra'] if rng.random() < 0.6 else (C['piedra_l'] if rng.random() < 0.5 else C['piedra_o'])
            x0, x1 = max(0, x + 1), min(w, x + ww)
            if x1 > x0:
                f[y:y + hh - 1, x0:x1] = tono
                f[y, x0:x1] = np.minimum(255, np.array(tono) + 18)          # luz arriba
                f[y + hh - 2, x0:x1] = np.array(tono) - 14                  # sombra abajo
            x += ww
        y += hh
    f[0:2, :] = C['alero']                       # sombra del alero
    f[-2:, :] = C['piedra_o']; f[-1, :] = C['junta']
    # ventanas iluminadas (dos hojas, como en la lámina)
    for vx in ventanas:
        x0 = max(1, min(w - VENT_W - 1, vx - VENT_W // 2)); y0 = 12
        f[y0 - 1:y0 + VENT_H + 1, x0 - 1:x0 + VENT_W + 1] = C['marco']
        for k, (a, b) in enumerate([(x0, x0 + VENT_W // 2 - 1), (x0 + VENT_W // 2 + 1, x0 + VENT_W)]):
            f[y0:y0 + VENT_H, a:b] = C['luz']
            f[y0:y0 + 2, a:b] = C['luz_l']
            f[y0 + VENT_H - 2:y0 + VENT_H, a:b] = C['luz_o']
            f[y0 + 4:y0 + 6, a + 2:b - 2] = C['madera_o']          # cortinilla
        f[y0 + VENT_H + 1, x0 - 2:x0 + VENT_W + 2] = C['piedra_l']   # alféizar
    # puerta de tablas
    x0 = puerta_x - PUERTA_W // 2; y0 = FACHADA_ART - PUERTA_H
    f[y0 - 2:, x0 - 2:x0 + PUERTA_W + 2] = C['marco']
    f[y0:, x0:x0 + PUERTA_W] = C['madera']
    for k in range(x0 + 3, x0 + PUERTA_W, 4): f[y0:, k] = C['madera_o']
    f[y0:y0 + 1, x0:x0 + PUERTA_W] = C['madera_l']
    f[y0 + 18:y0 + 20, x0 + PUERTA_W - 4:x0 + PUERTA_W - 2] = C['pomo']
    return Image.fromarray(f, 'RGB')

def linea_alero(crop):
    """Fila más oscura justo encima de las ventanas iluminadas: separa tejado y fachada."""
    a = np.asarray(crop.convert('L')).astype(float)
    h = a.shape[0]
    c = np.asarray(crop).astype(int)
    m = (c[..., 0] > 190) & (c[..., 1] > 120) & (c[..., 2] < 110)
    m[: int(h * 0.62)] = False
    filas = np.where(m.sum(1) >= 3)[0]
    techo_v = filas[0] if len(filas) else h - 25
    zona = range(max(10, techo_v - 32), techo_v - 2)
    return min(zona, key=lambda y: a[y, 10:-10].mean())

def amarillos(crop):
    a = np.asarray(crop).astype(int)
    m = (a[..., 0] > 190) & (a[..., 1] > 120) & (a[..., 2] < 110)
    cols = np.where(m.any(0))[0]
    if len(cols) == 0: return []
    grupos, ini = [], cols[0]
    for p, q in zip(cols, cols[1:]):
        if q - p > 6: grupos.append((ini, p)); ini = q
    grupos.append((ini, cols[-1]))
    return [(a_ + b) / 2 for a_, b in grupos if b - a_ > 3]

casas = []
for i, (x0, y0, x1, y1) in enumerate(CASAS):
    crop = mapa.crop((x0, y0, x1, y1))
    eave = linea_alero(crop)
    tejado = crop.crop((0, 0, crop.width, eave + 2))
    fach_ref = crop.crop((0, eave, crop.width, crop.height))
    w_art = max(TILE_ART * 3, round(crop.width / ART / TILE_ART) * TILE_ART)
    h_tej = round(tejado.height / ART)
    tej = a_arte(tejado, w_art, h_tej)
    TEJ_MAX = 50   # casa = 4 casillas de huella + 1 de alero: no tapa la calle de detrás
    if h_tej > TEJ_MAX:
        filas = list(range(6)) + [int(v) for v in np.linspace(6, h_tej - 7, TEJ_MAX - 12)] + list(range(h_tej - 6, h_tej))
        tej = Image.fromarray(np.asarray(tej)[filas], 'RGB'); h_tej = TEJ_MAX
    esc = w_art / crop.width
    vents = [v * esc for v in amarillos(fach_ref)]
    # la puerta: hueco entre ventanas más cercano al centro, ajustado a la casilla
    if len(vents) >= 2: centro = (vents[0] + vents[-1]) / 2
    elif len(vents) == 1: centro = vents[0] + (w_art * 0.3 if vents[0] < w_art / 2 else -w_art * 0.3)
    else: centro = w_art / 2
    col = int(min(w_art // TILE_ART - 1, max(0, centro // TILE_ART)))
    puerta_x = col * TILE_ART + TILE_ART // 2
    vents = [v for v in vents if abs(v - puerta_x) > (PUERTA_W + VENT_W) / 2 + 2]
    fach = fachada(w_art, puerta_x, [int(v) for v in vents], 1200 + i)
    casa = Image.new('RGB', (w_art, h_tej + FACHADA_ART))
    casa.paste(fach, (0, h_tej)); casa.paste(tej, (0, 0))
    casa = casa.quantize(palette=PAL, dither=Image.Dither.NONE).convert('RGB')   # una sola paleta para todo el 12
    rgba = sin_fondo(casa, SUELO_HIERBA + SUELO_GRAVA, 12, 't', max_y=round((248 - 236) / ART) + 1 if y0 in (236, 535, 770) else 1)
    guardar(f'casa{i}', x2(rgba), casillas=w_art // TILE_ART, puerta=col, alturaFachada=FACHADA_ART * 2,
            chimenea=bool(np.asarray(tejado).astype(int)[:20].std() > 0) and i in (1, 3, 5, 8, 11, 14, 16))
    casas.append(i)

with open(f'{OUT}/manifiesto.json', 'w') as fh:
    json.dump(manifiesto, fh, indent=1)
print('ok', len(manifiesto), 'piezas')
