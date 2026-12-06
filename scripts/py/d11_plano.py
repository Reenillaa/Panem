"""Plano del Distrito 11 (60 x 44 casillas), compartido por el arte (arte_d11.py) y el juego
(src/world/distritos.ts). Sigue la fila 1 de D11-agricultura.png: huertos de naranjos con caminos de
tierra, vallas y farolas; acequias de piedra con compuerta y rueda; plaza con el Ayuntamiento de teja
roja y el mercado de toldos a rayas; empaquetadora, vivero, escuela, casas de adobe y la estación.

Uso: python3 -I scripts/py/d11_plano.py  ->  src/game/d11.json

Leyenda del plano:
  .  hierba            ,  hierba con flores    :  camino de tierra     =  adoquín de la plaza
  _  losas del andén   |  vía                  ~  acequia mayor        w  acequia de los huertos de abajo
  p  bordillo de piedra  b  puente             #  huella de edificio   T  seto de naranjos del borde
  n  naranjo           N  naranjo de la fila enferma                   f  valla de madera
  l  farola            *  arbusto con flores   c  cajas de naranjas    k  cesta
  e  escalera          B  banco                G  compuerta            R  rueda de riego
  P  pozo              q  barril con flores
  A  aguja de la vía   V  verja de salida      m  carretilla           Z  tablón de anuncios
"""
import json

W, H = 60, 44
g = [['.'] * W for _ in range(H)]


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c


def rect(x, y, w, h, c):
    for j in range(y, y + h):
        for i in range(x, x + w): put(i, j, c)


# ---------------------------------------------------------------- bordes: seto de naranjos
rect(0, 0, W, 2, 'T'); rect(0, 0, 1, H, 'T'); rect(0, H - 1, W, 1, 'T'); rect(58, 0, 2, H, 'T')

# ---------------------------------------------------------------- vía y andén (este), aguja y verja
rect(57, 0, 1, H, '|')
rect(54, 2, 3, 11, '_')
rect(55, 13, 2, 30, ':')
put(56, 13, 'A')
put(56, 42, 'V'); put(57, 42, 'V')
rect(56, 43, 2, 1, ':')

# ---------------------------------------------------------------- acequias
rect(44, 0, 2, H, '~'); rect(43, 2, 1, H - 3, 'p'); rect(46, 2, 1, H - 3, 'p')
rect(13, 2, 30, 1, 'w'); rect(13, 2, 1, H - 3, 'w')          # ramal hacia los huertos de abajo
put(42, 2, 'G')                                              # compuerta del ramal
put(43, 2, 'p'); put(42, 1, 'T')
for x in (44, 45):
    put(x, 10, 'b'); put(x, 30, 'b')                         # puentes sobre la acequia mayor
put(13, 16, 'b'); put(13, 34, 'b')                           # puentes sobre el ramal
put(46, 24, 'R')                                             # rueda de riego (trabajo)

# ---------------------------------------------------------------- huertos de abajo (oeste): filas de naranjos
for y in range(5, 40, 3):
    for x in (2, 5, 8, 11):
        put(x, y, 'N' if (y in (26, 29) and x in (5, 8)) else 'n')
rect(1, 3, 12, 1, 'f'); put(7, 3, '.')
rect(1, 41, 12, 1, ','); put(3, 41, '*'); put(9, 41, '*')
for y in (7, 22, 37): rect(1, y, 12, 1, ':')                 # caminos entre filas
rect(6, 4, 2, 37, ':')                                       # camino central del huerto
for (x, y) in [(4, 7), (10, 22), (3, 37)]: put(x, y, 'l')
put(9, 13, 'k'); put(3, 31, 'c'); put(10, 34, 'c')

# ---------------------------------------------------------------- huertos de exportación (este)
for y in range(15, 41, 3):
    for x in (48, 51, 54):
        put(x, y, 'n')
rect(47, 13, 8, 1, 'f'); put(50, 13, ':'); put(51, 13, ':')
for y in (14, 26, 38): rect(47, y, 8, 1, ':')
put(49, 16, 'e'); put(50, 16, 'k'); put(52, 17, 'c'); put(53, 29, 'c'); put(47, 33, 'c'); put(52, 35, 'k')
put(47, 20, 'l'); put(53, 32, 'l')
rect(47, 7, 7, 4, ':'); rect(47, 10, 10, 1, ':'); rect(47, 11, 7, 2, ':')

# ---------------------------------------------------------------- pueblo: tierra por defecto, plaza de adoquín
rect(14, 3, 1, 40, ':'); rect(42, 3, 1, 40, ':')            # calles junto a las acequias
rect(15, 3, 27, 1, ':')                                      # callejón detrás de la plaza
rect(15, 9, 28, 11, '=')
rect(14, 19, 29, 1, '=')
rect(27, 20, 5, 6, '=')                                      # paso entre empaquetadora y vivero
for (x, y, w, h) in [(14, 25, 29, 2), (14, 32, 29, 2), (14, 39, 29, 2)]: rect(x, y, w, h, ':')
for (x, y0, y1) in [(28, 27, 32), (34, 27, 32), (35, 27, 32), (21, 34, 39), (27, 34, 39), (33, 34, 39), (38, 34, 39), (20, 27, 32)]:
    rect(x, y0, 1, y1 - y0, ':')
# jardincillos y flores junto a las fachadas
for (x, y) in [(15, 20), (26, 20), (32, 20), (41, 20), (41, 22), (15, 27), (41, 27), (16, 41), (24, 41), (30, 41), (36, 41), (40, 41), (41, 30), (33, 30), (26, 24), (32, 24)]: put(x, y, ',')
for (x, y) in [(14, 9), (42, 9), (14, 19), (42, 19), (14, 41), (42, 41)]: put(x, y, '*')

# ---------------------------------------------------------------- edificios (huellas). La puerta es una columna
# de la fila de abajo; «a» es el destino interior o el uso.
ED = [
    dict(id='herr', x=16, y=5, w=6, h=4, puerta=2, a='herr11'),
    dict(id='ayto', x=24, y=4, w=10, h=5, puerta=4, ancho_puerta=2, uso='puerta_ayto'),
    dict(id='clinica', x=36, y=5, w=6, h=4, puerta=3, a='clinica11'),
    dict(id='empaq', x=16, y=21, w=10, h=4, puerta=5, a='empaq11'),
    dict(id='vivero', x=33, y=21, w=8, h=4, puerta=4, a='vivero11'),
    dict(id='casa0', x=15, y=28, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='escuela', x=21, y=28, w=7, h=4, puerta=3, a='escuela11'),
    dict(id='casa1', x=29, y=28, w=5, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa2', x=36, y=28, w=5, h=4, puerta=3, uso='casa_cerrada'),
    dict(id='acogida', x=15, y=35, w=6, h=4, puerta=2, a='acogida11'),
    dict(id='casa3', x=22, y=35, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa4', x=28, y=35, w=5, h=4, puerta=2, a='casa11b'),
    dict(id='casa5', x=34, y=35, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa6', x=39, y=35, w=4, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='estacion', x=48, y=3, w=6, h=4, puerta=2, uso='estacion'),
]
# casa N del plano (para las rutinas «casa11_N»): las casas y la acogida
CASAS = ['casa0', 'casa1', 'casa2', 'casa3', 'casa4', 'casa5', 'casa6']
for e in ED:
    rect(e['x'], e['y'], e['w'], e['h'], '#')
    if e['id'] != 'estacion' and e['y'] > 4: rect(e['x'], e['y'] - 1, e['w'], 1, '#')      # el tejado tapa la fila de detrás

# puestos del mercado (toldo a rayas): fila de arriba libre para quien vende, mostrador debajo
PUESTOS = [dict(x=33, y=13, w=3), dict(x=36, y=13, w=3), dict(x=39, y=13, w=3)]
for p in PUESTOS:
    rect(p['x'], p['y'] + 1, p['w'], 1, '#')
put(22, 8, 'Z'); put(23, 8, 'Z')
for (x, y) in [(19, 15), (17, 18), (39, 18)]: put(x, y, 'B')
for (x, y) in [(15, 12), (34, 10), (23, 10), (15, 18), (42, 15), (26, 26), (32, 26), (14, 33), (42, 33), (20, 39), (34, 39)]: put(x, y, 'l')
for (x, y) in [(27, 21), (31, 21), (28, 25), (30, 22)]: put(x, y, 'c')
put(26, 22, 'm')
put(36, 18, 'P')                                             # pozo de la plaza
for (x, y) in [(25, 9), (32, 9), (16, 9), (40, 12), (21, 19), (35, 19)]: put(x, y, 'q')

# ---------------------------------------------------------------- puntos con nombre (rutinas, Cosecha, entrada)
def frente(id_, dy=1):
    e = next(e for e in ED if e['id'] == id_)
    return [e['x'] + e['puerta'], e['y'] + e['h'] - 1 + dy]

P = {
    'entrada': [55, 4, 'down'],
    'estacion11': [55, 7, 'left'],
    'canal_guarda': [41, 3, 'right'],
    'plaza11_agente': [27, 11, 'down'],
    'ayto_puerta': [30, 9, 'down'],
    'huerto_capataz': [50, 17, 'left'],
    'plaza11_2': [33, 11, 'down'],
    'mercado_puesto': [37, 13, 'down'],
    'plaza11_3': [21, 12, 'right'],
    'plaza11_banco': [20, 15, 'left'],
    'plaza11_4': [24, 16, 'up'],
    'plaza11_5': [17, 17, 'right'],
    'plaza11_6': [40, 11, 'left'],
    'mercado_2': [34, 16, 'up'],
    'mercado_3': [38, 17, 'up'],
    'mercado_4': [41, 16, 'left'],
    'empaq_jefe': [20, 26, 'down'],
    'empaq_1': [17, 26, 'up'],
    'empaq_2': [24, 26, 'left'],
    'empaq_3': [29, 23, 'left'],
    'canal_1': [43, 18, 'right'],
    'canal_2': [43, 37, 'right'],
    'canal_3': [46, 27, 'left'],
    'huerto_1': [4, 6, 'down'],
    'huerto_2': [10, 10, 'left'],
    'huerto_3': [7, 19, 'down'],
    'huerto_4': [3, 25, 'right'],
    'huerto_5': [10, 31, 'up'],
    'huerto_6': [49, 21, 'down'],
    'huerto_7': [52, 27, 'left'],
    'huerto_8': [50, 33, 'right'],
    'cosecha_alcalde': [29, 9, 'down'],
    'cosecha_fila': [27, 14, 'up'],
    'cosecha_jugador': [27, 12, 'up'],
    'tarima': [26, 10],
    'escuela_1': [22, 33, 'up'], 'escuela_2': [27, 33, 'left'], 'escuela_3': [19, 33, 'right'],
}
for k, cid in enumerate(CASAS):
    x, y = frente(cid); P[f'casa11_{k}'] = [x + (1 if k % 2 else -1), y, 'down']

# huecos que no deben quedar tapados: puertas y puntos
for e in ED:
    for d in range(e.get('ancho_puerta', 1)):
        put(e['x'] + e['puerta'] + d, e['y'] + e['h'], ':' if g[e['y'] + e['h']][e['x'] + e['puerta'] + d] not in '=' else '=')
for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert g[y][x] in '.,:=_bp', (k, x, y, g[y][x])

# ---------------------------------------------------------------- todo lo pisable conectado con la entrada
SOLIDO = set('T|~w#nNfl*ckeBGRAVZmPq')
def vecinos(x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H: yield nx, ny
vistos = {(55, 4)}; cola = [(55, 4)]
while cola:
    x, y = cola.pop()
    for nx, ny in vecinos(x, y):
        if (nx, ny) not in vistos and g[ny][nx] not in SOLIDO: vistos.add((nx, ny)); cola.append((nx, ny))
for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert (x, y) in vistos, ('punto aislado', k, x, y)
for e in ED:
    fx, fy = e['x'] + e['puerta'], e['y'] + e['h']
    assert (fx, fy) in vistos, ('puerta aislada', e['id'])
islas = [(x, y) for y in range(H) for x in range(W) if g[y][x] not in SOLIDO and (x, y) not in vistos]
for (x, y) in islas: g[y][x] = '*' if g[y][x] in '.,' else g[y][x]
print('islas rellenadas', len(islas))

json.dump({'w': W, 'h': H, 'plano': [''.join(r) for r in g], 'edificios': ED, 'puestos': PUESTOS, 'casas': CASAS, 'puntos': P},
          open('src/game/d11.json', 'w'), indent=1, ensure_ascii=False)
print('\n'.join(''.join(r) for r in g))
