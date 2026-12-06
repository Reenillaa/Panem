"""Plano del Distrito 8 (60 x 48 casillas), compartido por el arte (arte_d8.py) y el juego
(src/world/distritos.ts). Sigue la fila 1 y 2 de D08-textiles.png: ciudad amurallada de piedra con
calles de losa rosada; casas en terrazas con muros de piedra y escaleras y tejados de chapa azul oxidada;
fábrica textil de ladrillo rojo con chimeneas y noria sobre el canal; tintorería con tinas de tinte rojo,
azul y morado y tendederos de telas; Ayuntamiento de tejado verde con cúpula y estandartes del tridente;
puestos del mercado de telas con toldos a rayas; tienda de telas; almacén del muelle con grúa y fardos;
patio de entrenamiento con dianas; muralla almenada con la puerta de los estandartes.

Uso: python3 -I scripts/py/d8_plano.py  ->  src/game/d8.json

Leyenda del plano:
  .  hierba            ,  hierba con flores    =  losa rosada de la ciudad   :  tierra
  _  losas del andén   |  vía                  a  arena del patio            ~  agua del canal
  m  agua del canal que se tiñe (conflicto «tinte»)   b  puente de piedra    E  mosaico del tridente
  W  muro de terraza (cara de piedra, no se pisa)      S  escalera de piedra
  T  borde de árboles y setos   #  huella de edificio   M  muralla almenada   V  puerta de la muralla
  n  árbol     f  valla de madera   l  farola    *  arbusto con flores   B  banco   q  barril con flores
  Z  tablón    A  aguja de la vía   C  tendedero con telas (2 casillas)   U  tina de tinte
  D  diana     L  armero de lanzas  N  noria (2 casillas, en el canal)   G  grúa del muelle
  F  fardos    c  carro de fardos   O  desagüe de la tintorería   J  jardinera con flores
  X  fardo caído al canal (conflicto «fardo»)   Y  fardo secándose en el muelle (si se saca)
  j  aviso de deudor (si se multa)
"""
import json

W, H = 60, 48
g = [['.'] * W for _ in range(H)]


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c


def rect(x, y, w, h, c):
    for j in range(y, y + h):
        for i in range(x, x + w): put(i, j, c)


# ---------------------------------------------------------------- bordes, vía, andén, aguja, muralla y puerta
rect(0, 0, W, 2, 'T'); rect(0, 0, 1, H, 'T'); rect(0, H - 1, W, 1, 'T'); rect(58, 0, 2, H, 'T')
rect(57, 0, 1, H, '|')
rect(54, 2, 3, 9, '_')
put(56, 11, 'A'); put(55, 11, '=')
rect(55, 12, 2, 34, '=')
rect(1, 46, 55, 1, 'M')
put(56, 46, 'V'); put(57, 46, 'V')
rect(56, 47, 2, 1, '=')

# ---------------------------------------------------------------- calles de losa
rect(1, 11, 54, 2, '=')                                      # calle mayor
rect(14, 13, 2, 33, '='); rect(44, 13, 2, 33, '=')          # calles norte-sur
rect(1, 38, 54, 2, '='); rect(1, 45, 54, 1, '=')
rect(30, 31, 2, 7, '=')                                      # del puente del centro a la calle de abajo

# ---------------------------------------------------------------- noroeste: casas en terraza, muro y escaleras
rect(1, 2, 20, 7, '.')
rect(1, 9, 20, 2, ',')
rect(1, 8, 20, 1, 'W')
for x in (5, 6, 17, 18): put(x, 8, 'S')
for (x, y) in [(7, 5), (13, 5), (20, 3)]: put(x, y, "n")
for (x, y) in [(1, 7), (19, 7), (10, 9), (2, 10)]: put(x, y, '*')

# ---------------------------------------------------------------- patio de entrenamiento (arena, vallas, dianas, armero)
rect(22, 2, 13, 8, 'a')
for x in range(22, 35):
    if x not in (27, 28, 29): put(x, 9, 'f')
for y in range(3, 9): put(22, y, 'f'); put(34, y, 'f')
rect(22, 10, 13, 1, 'W')
for x in (27, 28, 29): put(x, 10, 'S')
for x in (26, 29, 32): put(x, 3, 'D')
put(24, 3, 'L'); put(31, 7, '*'); put(24, 8, '*')
rect(21, 2, 1, 9, '.'); rect(35, 2, 1, 9, '.')

# ---------------------------------------------------------------- noreste: jardines y tendederos
rect(36, 2, 12, 9, '.')
rect(36, 9, 12, 2, ',')
for (x, y) in [(36, 3), (46, 9), (21, 6), (35, 4), (47, 2)]: put(x, y, 'n')
put(38, 9, 'C'); put(39, 9, 'C')

# ---------------------------------------------------------------- plaza del Ayuntamiento y mercado de telas
rect(16, 13, 28, 13, '=')
rect(16, 13, 9, 1, ',')
for x in (17, 19, 21): put(x, 13, 'C'); put(x + 1, 13, 'C')
rect(28, 20, 4, 2, 'E')                                      # mosaico del tridente delante del Ayuntamiento
rect(16, 21, 6, 5, '.'); rect(37, 21, 7, 5, '.')             # jardines (la plaza no es un mar de losas)
rect(22, 23, 3, 3, ','); rect(34, 23, 3, 3, ',')
for (x, y) in [(17, 22), (20, 25), (38, 22), (42, 24), (40, 25)]: put(x, y, 'n')
for (x, y) in [(19, 22), (43, 21), (16, 25), (24, 25), (34, 25)]: put(x, y, '*')
for (x, y) in [(22, 21), (37, 21)]: put(x, y, 'B')
for (x, y) in [(24, 19), (35, 19), (16, 19), (43, 19), (27, 24), (32, 24), (14, 26), (45, 26), (14, 37), (45, 37), (14, 44), (45, 44)]: put(x, y, 'l')
for (x, y) in [(36, 17), (43, 17), (23, 18)]: put(x, y, 'q')
put(17, 19, 'Z'); put(18, 19, 'Z')

# ---------------------------------------------------------------- oeste: tintorería y su patio de tinas
rect(1, 13, 13, 7, '=')
rect(10, 13, 4, 7, '=')
for (x, y) in [(10, 15), (12, 15), (11, 17)]: put(x, y, 'U')
put(10, 13, 'C'); put(11, 13, 'C'); put(12, 13, 'C'); put(13, 13, 'C')
put(1, 19, 'J'); put(13, 19, 'J')

# ---------------------------------------------------------------- canal: muelles, puentes, noria, grúa, fardos
rect(1, 20, 13, 6, '.')
rect(1, 26, 54, 2, '=')                                      # muelle norte
rect(1, 28, 53, 3, '~')                                      # canal (corre hacia el oeste)
rect(1, 28, 11, 3, 'm')                                      # aguas abajo del desagüe: se tiñe
rect(54, 28, 1, 3, 'T')
rect(1, 31, 54, 1, '=')                                      # muelle sur
for x0 in (14, 30, 44): rect(x0, 28, 2, 3, 'b')
put(12, 28, 'N'); put(13, 28, 'N')
put(11, 27, 'O')
put(52, 27, 'G'); put(48, 27, 'F'); put(53, 26, 'F'); put(50, 27, 'c')
put(38, 29, 'X'); put(40, 27, 'Y'); put(46, 27, 'j')

# ---------------------------------------------------------------- sur: terraza con tendederos y jardineras sobre el canal
rect(1, 32, 54, 2, '.')
for x in (3, 9, 18, 25, 36, 48): put(x, 32, 'C'); put(x + 1, 32, 'C')
for x in (6, 22, 34, 41, 52): put(x, 32, 'J')
rect(46, 34, 8, 4, ',')
for (x, y) in [(47, 35), (52, 34), (50, 41), (53, 43)]: put(x, y, 'n')

# ---------------------------------------------------------------- edificios (huellas): la puerta es una columna de la fila
# de abajo; «a» es el destino interior y «uso» lo que pasa al usarla
ED = [
    dict(id='casa0', x=2, y=3, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa1', x=8, y=3, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa2', x=14, y=3, w=6, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa3', x=37, y=4, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa4', x=42, y=4, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='estacion', x=48, y=3, w=6, h=4, puerta=2, uso='estacion'),
    dict(id='tinte', x=2, y=14, w=7, h=4, puerta=3, a='tinte8'),
    dict(id='fabrica', x=2, y=21, w=11, h=5, puerta=5, a='fabrica8'),
    dict(id='ayto', x=25, y=14, w=10, h=5, puerta=4, ancho_puerta=2, uso='puerta_ayto'),
    dict(id='telas', x=37, y=14, w=6, h=3, puerta=3, a='telas8'),
    dict(id='escuela', x=47, y=14, w=6, h=4, puerta=3, a='escuela8'),
    dict(id='almacen', x=46, y=21, w=8, h=5, puerta=4, a='almacen8'),
    dict(id='casa5', x=2, y=34, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa6', x=8, y=34, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='acogida', x=17, y=34, w=6, h=4, puerta=3, a='acogida8'),
    dict(id='casa7', x=24, y=34, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa8', x=33, y=34, w=5, h=4, puerta=2, a='casa8b'),
    dict(id='casa9', x=39, y=34, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa10', x=2, y=41, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa11', x=8, y=41, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa12', x=17, y=41, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa13', x=23, y=41, w=6, h=4, puerta=3, uso='casa_cerrada'),
    dict(id='casa14', x=33, y=41, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa15', x=39, y=41, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa16', x=47, y=41, w=5, h=4, puerta=2, uso='casa_cerrada'),
]
CASAS = ['casa0', 'casa1', 'casa2', 'casa3', 'casa4', 'casa5', 'casa6', 'casa7', 'casa9', 'casa10', 'casa11', 'casa12', 'casa13', 'casa14', 'casa15', 'casa16', 'casa8']
rect(14, 32, 2, 2, '='); rect(44, 32, 2, 2, '='); rect(30, 32, 2, 2, '=')   # las calles cruzan la terraza
for e in ED:
    rect(e['x'], e['y'], e['w'], e['h'], '#')
    if e['id'] != 'estacion': rect(e['x'], e['y'] - 1, e['w'], 1, '#')     # el tejado tapa la fila de detrás
# hierba entre las casas del sur
for x in (7, 13, 23, 29, 32, 38, 43): rect(x, 34, 1, 4, ',')
for x in (7, 13, 22, 29, 32, 38, 43, 46, 52, 53): rect(x, 41, 1, 4, ',')
rect(16, 34, 1, 4, ','); rect(16, 41, 1, 4, ',')
rect(29, 41, 1, 4, ','); rect(30, 40, 3, 5, '.'); put(31, 42, 'n')

# puestos del mercado de telas (toldos a rayas): fila de arriba libre para quien vende
PUESTOS = [dict(x=16, y=15, w=4), dict(x=20, y=15, w=4)]
for p in PUESTOS:
    rect(p['x'], p['y'] + 1, p['w'], 1, '#')

# ---------------------------------------------------------------- puntos con nombre (rutinas, Cosecha, entrada)
def frente(id_, dy=1):
    e = next(e for e in ED if e['id'] == id_)
    return [e['x'] + e['puerta'], e['y'] + e['h'] - 1 + dy]

P = {
    'entrada': [55, 4, 'down'],
    'estacion8': [55, 7, 'left'],
    'ayto_puerta': [31, 20, 'down'],
    'plaza8_agente': [28, 23, 'up'],
    'puerta_muralla': [55, 44, 'down'],
    'muelle_capataz': [49, 26, 'down'],
    'muelle_1': [47, 26, 'right'],
    'muelle_2': [51, 26, 'up'],
    'canal_1': [36, 27, 'down'],
    'canal_2': [20, 31, 'up'],
    'tinas_1': [11, 16, 'left'],
    'tinas_2': [13, 18, 'up'],
    'tendedero_1': [5, 31, 'up'],
    'tendedero_2': [26, 31, 'up'],
    'patio_1': [27, 6, 'up'],
    'patio_2': [30, 5, 'up'],
    'terraza_1': [10, 10, 'down'],
    'mercado_puesto': [17, 15, 'down'],
    'mercado_2': [18, 18, 'up'],
    'mercado_3': [22, 18, 'up'],
    'plaza8_2': [33, 22, 'left'],
    'plaza8_3': [20, 20, 'right'],
    'plaza8_4': [26, 22, 'up'],
    'plaza8_5': [36, 24, 'left'],
    'plaza8_6': [41, 19, 'left'],
    'telas_fuera': [41, 18, 'down'],
    'jardin_1': [49, 37, 'up'],
    'cosecha_alcalde': [30, 20, 'down'],
    'cosecha_fila': [30, 25, 'up'],
    'cosecha_jugador': [29, 23, 'up'],
    'tarima': [27, 21],
}
for k, cid in enumerate(CASAS):
    x, y = frente(cid); P[f'casa8_{k}'] = [x + (1 if k % 2 else -1), y, 'down']

for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert g[y][x] in '.,:=_aSEb', (k, x, y, g[y][x])

# ---------------------------------------------------------------- todo lo pisable conectado con la entrada
SOLIDO = set('T|#~mWMVnflBqZACUDLNGFcOJ*')         # «X», «Y» y «j» solo estorban cuando se ven
def vecinos(x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H: yield nx, ny
def libre(x, y): return g[y][x] not in SOLIDO and g[y][x] not in 'XYj'
vistos = {(55, 4)}; cola = [(55, 4)]
while cola:
    x, y = cola.pop()
    for nx, ny in vecinos(x, y):
        if (nx, ny) not in vistos and libre(nx, ny): vistos.add((nx, ny)); cola.append((nx, ny))
for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert (x, y) in vistos, ('punto aislado', k, x, y)
for e in ED:
    fx, fy = e['x'] + e['puerta'], e['y'] + e['h']
    assert (fx, fy) in vistos, ('puerta aislada', e['id'])
for p in PUESTOS: assert (p['x'] + 1, p['y']) in vistos, ('puesto aislado', p)
for (x, y) in [(38, 29)]: assert any((x + dx, y + dy) in vistos for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0), (0, -2), (0, 2))), 'fardo sin acceso'
assert (11, 26) in vistos
islas = [(x, y) for y in range(H) for x in range(W) if libre(x, y) and (x, y) not in vistos]
print('islas', islas)
for (x, y) in islas:
    if g[y][x] in '.,': g[y][x] = '*'

json.dump({'w': W, 'h': H, 'plano': [''.join(r) for r in g], 'edificios': ED, 'puestos': PUESTOS, 'casas': CASAS, 'puntos': P},
          open('src/game/d8.json', 'w'), indent=1, ensure_ascii=False)
print('\n'.join(''.join(r) for r in g))
