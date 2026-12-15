"""Plano del Distrito 12 (84 x 62 casillas), compartido por el arte (arte_d12m.py, arte_collage.py) y el
juego (src/world/d12.ts). Sigue D12-collage.png y la calidad de DETALLE-04-mapa.png:
  - norte: bosque espeso, la alambrada con su hueco y la Pradera (ovejas, tocones, flores, charca);
  - un muro de contención de piedra separa la Pradera (arriba) de la Veta (abajo), con escaleras;
  - oeste: la ladera de roca con la bocamina, el patio de carbón embarrado y la Estación de Carbón;
  - centro: la Veta, calles empedradas que serpentean entre casas, callejones de tierra, tendederos,
    patios y la casa verde (la tuya) con jardín y valla;
  - este: la plaza de losas con el Edificio de Justicia, la Panadería y la Clínica;
  - sur: la vía de la mina, que cruza el distrito hasta el andén y sale por la verja hacia el 11.

Uso: python3 -I scripts/py/d12_plano.py  ->  src/game/d12.json

Leyenda (suelo):
  .  hierba de la Veta     p  Pradera (hierba alta)   k  suelo del bosque     =  adoquín de la calle
  :  tierra / barro        c  barro de carbón         _  losas de la plaza    a  andén de tablas
  R  ladera de roca (no se pisa)   W  muro de contención (no se pisa)   S  escalera de piedra
  ~  agua de la charca y el arroyo (no se pisa)   v  vía (se pisa; los raíles se pintan en el suelo)
Leyenda (cosas con altura o uso):
  T  árboles del borde    n  árbol suelto    m  arbusto    *  flores    t  tocón    F  alambrada   h  hueco
  f  valla de madera      l  farola          B  banco      x  barril    z  cajas    s  saco     o  montón de carbón
  w  vagoneta (sobre la vía)   L  tendedero (2)   M  macetas   g  gato   O  oveja   Z  tablón (2)   A  aguja
  V  verja (2)    #  huella de edificio    r  rocas sueltas    j  juncos
"""
import json

W, H = 84, 62
g = [['.'] * W for _ in range(H)]


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c


def rect(x, y, w, h, c):
    for j in range(y, y + h):
        for i in range(x, x + w): put(i, j, c)


def camino(pts, c, ancho=2):
    """Calle o camino por una polilínea de tramos horizontales y verticales."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if y0 == y1: rect(min(x0, x1), y0, abs(x1 - x0) + ancho, ancho, c)
        else: rect(x0, min(y0, y1), ancho, abs(y1 - y0) + ancho, c)


# ---------------------------------------------------------------- bosque, alambrada y Pradera
rect(0, 0, W, 7, 'T')
rect(56, 2, 9, 5, 'k')                                       # claro del bosque tras el hueco
for (x, y) in [(57, 2), (63, 2), (64, 5)]: put(x, y, 'T')
rect(0, 7, W, 1, 'F'); put(60, 7, 'h')
rect(0, 8, W, 10, 'p')
rect(0, 0, 2, H, 'T'); rect(82, 0, 2, H, 'T'); rect(0, 60, W, 2, 'T')
# charca con juncos y su arroyo que baja del bosque
rect(73, 7, 2, 4, '~'); put(73, 7, 'F'); put(74, 7, 'F')
rect(71, 11, 7, 4, '~'); rect(72, 10, 5, 1, '~'); rect(72, 15, 5, 1, '~')
for (x, y) in [(70, 12), (78, 13), (71, 15), (77, 11)]: put(x, y, 'j')
# senda de tierra desde las escaleras hasta el hueco de la alambrada
camino([(33, 17), (33, 14), (44, 14), (44, 10), (60, 10), (60, 8)], ':', 1)
put(60, 8, ':'); put(60, 9, ':')
for (x, y) in [(9, 9), (22, 10), (49, 13), (66, 9), (80, 15), (27, 15)]: put(x, y, 't')
for (x, y) in [(5, 12), (17, 14), (38, 9), (53, 15), (68, 16), (79, 9)]: put(x, y, 'n')
for (x, y) in [(12, 15), (25, 9), (41, 16), (57, 13), (64, 12), (30, 11), (15, 10)]: put(x, y, 'm')
for (x, y) in [(7, 15), (20, 12), (36, 12), (47, 9), (55, 16), (62, 15), (69, 9), (3, 9)]: put(x, y, '*')
for (x, y) in [(24, 12), (29, 9), (51, 11)]: put(x, y, 'O')

# ---------------------------------------------------------------- muro de contención entre la Pradera y la Veta
rect(16, 18, 66, 1, 'W')
for x in (33, 34, 76, 77): put(x, 18, 'S')

# ---------------------------------------------------------------- oeste: ladera, bocamina, patio de carbón
rect(2, 14, 14, 5, 'R'); rect(2, 19, 14, 2, 'R'); rect(16, 14, 1, 5, 'R')
rect(2, 21, 15, 26, 'c')
rect(2, 47, 16, 6, 'c')
for (x, y) in [(3, 25), (14, 22), (3, 40), (15, 44), (11, 36), (3, 33)]: put(x, y, 'o')
for (x, y) in [(16, 25), (10, 45), (16, 38)]: put(x, y, 's')
for (x, y) in [(12, 22), (15, 36)]: put(x, y, 'x')
for (x, y) in [(16, 30), (2, 46)]: put(x, y, 'z')
for (x, y) in [(2, 22), (16, 21), (2, 51)]: put(x, y, 'r')
put(9, 22, 'l'); put(9, 40, 'l')

# ---------------------------------------------------------------- la Veta: calles empedradas que serpentean
rect(17, 19, 65, 2, '.')                                     # franja de hierba al pie del muro
camino([(17, 32), (24, 32), (24, 30), (40, 30), (40, 32), (56, 32)], '=')       # calle de la Veta
camino([(19, 22), (56, 22)], '=')                                                # calle alta
camino([(17, 42), (30, 42), (30, 44), (56, 44)], '=')                            # calle baja
camino([(19, 22), (19, 42)], '=')                                                # callejón oeste
camino([(36, 30), (36, 44)], '=')
camino([(50, 22), (50, 32)], '=')
camino([(33, 19), (33, 22)], '=')                                                # de la escalera a la calle alta
camino([(52, 44), (52, 50)], ':')                                                # al andén por detrás
# callejones de tierra y patios traseros
rect(21, 24, 14, 1, ':'); rect(38, 24, 11, 1, ':')
rect(21, 34, 14, 1, ':'); rect(38, 34, 11, 1, ':')
rect(42, 34, 8, 7, '.')                                                          # jardín de la casa verde

# ---------------------------------------------------------------- este: la plaza
rect(56, 19, 26, 2, '.')
rect(56, 27, 26, 19, '_')
rect(56, 21, 6, 6, '_'); rect(74, 21, 8, 6, '_')
camino([(56, 22), (61, 22)], '='); camino([(56, 32), (57, 32)], '=')
camino([(54, 44), (57, 44)], '=')
camino([(76, 19), (76, 21)], '=')
rect(57, 41, 3, 4, '.'); rect(79, 41, 3, 4, '.')                                 # parterres
rect(69, 34, 4, 3, '.')
for (x, y) in [(58, 42), (80, 42), (70, 35)]: put(x, y, 'n')
for (x, y) in [(59, 44), (79, 44), (72, 36), (69, 36)]: put(x, y, '*')
for (x, y) in [(60, 33), (79, 33), (66, 40), (75, 40)]: put(x, y, 'B')
for (x, y) in [(57, 28), (80, 28), (57, 36), (80, 36), (63, 45), (74, 45), (61, 27), (74, 27)]: put(x, y, 'l')
put(58, 28, 'Z'); put(59, 28, 'Z')

# ---------------------------------------------------------------- sur: vía de la mina, andén, verja
rect(2, 53, 80, 7, '.')
rect(54, 46, 28, 4, '.')
camino([(52, 50), (73, 50)], 'a', 3)                                             # andén de tablas
rect(64, 45, 2, 1, '_')
for x in range(6, 75): put(x, 53, 'v')
for y in range(21, 54): put(6, y, 'v')
for y in range(53, 60): put(77, y, 'v')
rect(74, 53, 4, 1, 'v')
put(76, 59, 'V'); put(77, 59, 'V'); rect(76, 60, 2, 2, 'v'); put(76, 60, '.'); put(76, 61, '.')
put(79, 52, 'A')
for (x, y) in [(6, 31), (6, 41), (40, 53)]: put(x, y, 'w')
for (x, y) in [(8, 56), (19, 57), (31, 55), (46, 56), (60, 57), (70, 56), (80, 57), (13, 54), (27, 58)]: put(x, y, 'n')
for (x, y) in [(23, 55), (37, 57), (54, 55), (66, 55), (11, 58)]: put(x, y, 'm')
for (x, y) in [(16, 55), (44, 58), (58, 54)]: put(x, y, '*')
for (x, y) in [(55, 49), (72, 49)]: put(x, y, 'x')
put(73, 49, 'z'); put(53, 49, 's')

# ---------------------------------------------------------------- edificios (huellas): la puerta es una columna de la fila de abajo
# «a» es el destino interior, «uso» lo que pasa al usarla
ED = [
    dict(id='bocamina', x=4, y=17, w=5, h=4, puerta=2, uso='galeria'),
    dict(id='estacion', x=8, y=26, w=8, h=4, puerta=3, uso='estacion'),
    dict(id='hob', x=21, y=46, w=7, h=4, puerta=3, a='hob_in'),
    dict(id='justicia', x=62, y=21, w=12, h=6, puerta=5, ancho_puerta=2, uso='puerta_justicia'),
    dict(id='panaderia', x=62, y=37, w=6, h=4, puerta=1, a='panaderia_in'),
    dict(id='clinica', x=74, y=37, w=5, h=4, puerta=2, a='clinica_in'),
    dict(id='caseta', x=62, y=45, w=5, h=4, puerta=2, uso='casa_cerrada'),
]
# casas de la Veta (k = índice de casa de la historia; la 0 es la tuya, la casa verde del jardín)
CASAS = [
    dict(x=43, y=36, w=6, puerta=3),     # 0 tu casa
    dict(x=21, y=25, w=5, puerta=2), dict(x=27, y=25, w=6, puerta=3), dict(x=38, y=25, w=4, puerta=1),
    dict(x=43, y=25, w=5, puerta=2), dict(x=52, y=25, w=4, puerta=1),
    dict(x=21, y=35, w=5, puerta=2), dict(x=27, y=35, w=4, puerta=2), dict(x=31, y=35, w=4, puerta=1),
    dict(x=38, y=35, w=4, puerta=2), dict(x=52, y=35, w=4, puerta=1),
    dict(x=32, y=47, w=6, puerta=2), dict(x=39, y=47, w=4, puerta=1), dict(x=44, y=47, w=5, puerta=3),
    dict(x=21, y=16, w=4, puerta=1),
]
# la casa 14 queda arriba, en la Pradera, junto a las escaleras: la de los pastores
CASAS[14] = dict(x=24, y=12, w=4, puerta=2)
for k, c in enumerate(CASAS):
    c['id'] = f'casa{k}'; c['h'] = 4
    ED.append(dict(id=f'casa{k}', x=c['x'], y=c['y'], w=c['w'], h=4, puerta=c['puerta'], casa=k))
for e in ED:
    rect(e['x'], e['y'], e['w'], e['h'], '#')
    if e['id'] not in ('bocamina',): rect(e['x'], e['y'] - 1, e['w'], 1, '#')
# delante de cada fachada, un paso de tierra pisada que llega a la calle
for c in CASAS:
    for x in range(c['x'] - 1, c['x'] + c['w'] + 1):
        if 0 <= x < W and g[c['y'] + 4][x] in '.p': put(x, c['y'] + 4, ':')
rect(21, 29, 29, 1, ':'); rect(21, 39, 21, 1, ':'); rect(21, 51, 30, 1, ':')
# la puerta de cada casa da a algo pisable
for e in ED:
    fx, fy = e['x'] + e['puerta'], e['y'] + e['h']
    if g[fy][fx] in '.p': put(fx, fy, ':')
# jardín de la casa verde: valla con portillo
for x in range(42, 50):
    if x != 46: put(x, 41, 'f')
for y in range(35, 41): put(42, y, 'f'); put(49, y, 'f')
put(46, 41, ':'); put(43, 40, 'm'); put(48, 40, '*')
# detalles de la Veta: tendederos, barriles, macetas, farolas, gato
for (x, y) in [(23, 33), (44, 33), (25, 23), (46, 23)]: put(x, y, 'L'); put(x + 1, y, 'L')
for (x, y) in [(26, 29), (35, 29), (49, 31), (18, 40), (29, 50)]: put(x, y, 'x')
for (x, y) in [(20, 29), (48, 29), (34, 39), (26, 39), (55, 39)]: put(x, y, 'M')
for (x, y) in [(21, 30), (42, 29), (29, 41), (48, 43), (18, 26), (55, 30), (35, 23), (21, 45)]: put(x, y, 'l')
for (x, y) in [(28, 50), (31, 49)]: put(x, y, 'z')
put(47, 30, 'g')
rect(18, 46, 3, 5, '.'); rect(28, 46, 4, 5, ':'); rect(49, 46, 3, 5, '.'); rect(32, 46, 17, 1, '.')
for (x, y) in [(18, 48), (50, 47), (54, 41)]: put(x, y, 'n')
for (x, y) in [(19, 47), (49, 49), (28, 47)]: put(x, y, 'm')

# ---------------------------------------------------------------- puntos con nombre (rutinas, historia, entradas)
def frente(e, dy=0):
    return [e['x'] + e['puerta'], e['y'] + e['h'] + dy]
EDI = {e['id']: e for e in ED}
P = {
    'pradera_1': [45, 12, 'down'], 'pradera_2': [56, 11, 'left'], 'pradera_3': [32, 13, 'down'],
    'mina_boca': frente(EDI['bocamina']) + ['up'], 'mina_1': [9, 21, 'left'], 'mina_2': [4, 23, 'right'],
    'estacion_capataz': [11, 31, 'down'], 'estacion_1': [8, 32, 'up'], 'estacion_2': [13, 32, 'up'],
    'estacion_3': [16, 28, 'left'], 'estacion_4': [4, 30, 'right'],
    'veta_1': [23, 31, 'right'], 'veta_2': [33, 23, 'down'], 'veta_3': [31, 31, 'left'], 'veta_4': [42, 33, 'down'],
    'veta_5': [20, 38, 'up'], 'veta_6': [33, 43, 'right'], 'veta_7': [51, 27, 'left'], 'veta_8': [48, 45, 'up'],
    'veta_9': [41, 45, 'left'], 'veta_10': [25, 43, 'down'],
    'hob_1': [27, 51, 'left'],
    'plaza_agente': [66, 28, 'down'], 'justicia_puerta': [68, 27, 'down'],
    'plaza_1': [60, 31, 'right'], 'plaza_2': [76, 32, 'down'], 'plaza_3': [63, 35, 'up'], 'plaza_4': [72, 33, 'left'],
    'plaza_5': [58, 38, 'right'], 'plaza_6': [69, 39, 'down'], 'plaza_7': [77, 42, 'up'], 'plaza_8': [78, 29, 'left'],
    'plaza_9': [61, 43, 'right'],
    'anden': [64, 51, 'down'], 'entrada': [64, 51, 'up'],
    'cosecha_alcalde': [67, 28, 'down'], 'cosecha_agente': [64, 28, 'down'],
    'cosecha_fila': [68, 33, 'up'], 'cosecha_jugador': [67, 32, 'up'],
    'tarima': [65, 29],
    'panaderia_frente': frente(EDI['panaderia']) + ['down'], 'clinica_frente': frente(EDI['clinica']) + ['down'],
    'hob_frente': frente(EDI['hob']) + ['down'], 'justicia_frente': [68, 27, 'down'],
    'mina_frente': frente(EDI['bocamina']) + ['down'], 'casa_frente': frente(EDI['casa0']) + ['down'],
}
for k, c in enumerate(CASAS):
    P[f'casa:{k}'] = [c['x'] + c['puerta'] + (1 if c['puerta'] + 1 < c['w'] else -1), c['y'] + 4, 'down']
USOS = {'hierbas:0': [40, 11], 'hierbas:1': [54, 9], 'hierbas:2': [67, 14], 'hierbas:3': [60, 4], 'trampa': [58, 4],
        'tablon': [58, 28], 'tablon_2': [59, 28], 'urna': [66, 30], 'urna_2': [69, 30], 'aguja': [79, 52]}

SOLIDO = set('TRW~nmtFfl BxzsowLMgOZAV#rj*')
# la tarima de la Cosecha (6x2) y la pantalla tapan la plaza solo cuando están: no cuentan aquí
def libre(x, y): return g[y][x] not in SOLIDO
ERR = []
for k, v in P.items():
    if k == 'tarima': continue
    x, y = v[0], v[1]
    if not libre(x, y): ERR.append((k, x, y, g[y][x]))
vistos = {(64, 51)}; cola = [(64, 51)]
while cola:
    x, y = cola.pop()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in vistos and libre(nx, ny): vistos.add((nx, ny)); cola.append((nx, ny))
for k, v in P.items():
    if k == 'tarima': continue
    if (v[0], v[1]) not in vistos: ERR.append(('punto aislado', k, v))
for e in ED:
    if tuple(frente(e)) not in vistos: ERR.append(('puerta aislada', e['id'], frente(e)))
for k, (x, y) in USOS.items():
    if not any((x + dx, y + dy) in vistos for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0))): ERR.append(('uso sin acceso', k))
islas = [(x, y) for y in range(H) for x in range(W) if libre(x, y) and (x, y) not in vistos and g[y][x] not in 'v']
print('islas', islas)
for (x, y) in islas:
    if g[y][x] in '.p:': g[y][x] = 'm'

json.dump({'w': W, 'h': H, 'plano': [''.join(r) for r in g], 'edificios': ED, 'casas': CASAS, 'puntos': P, 'usos': USOS, 'puestos': []},
          open('src/game/d12.json', 'w'), indent=1, ensure_ascii=False)
print('\n'.join(f'{y:2d} ' + ''.join(r) for y, r in enumerate(g)))
print('ERRORES', ERR)
assert not ERR
