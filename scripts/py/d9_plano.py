"""Plano del Distrito 9 (60 x 48 casillas), compartido por el arte (arte_d9.py) y el juego
(src/world/distritos.ts). Sigue la fila 1 de D09-cereales.png: trigales dorados cercados con vallas de
troncos y caminos de adoquín gris entre ellos; espantapájaros y gavillas en la parte segada; silos de chapa
con tuberías, granero rojo con la trilladora, Cooperativa de Granos de piedra con estandartes verdes,
Mercado de Semillas con toldo verde y blanco, Salón Cívico de columnas, casas de piedra con tejado de teja
roja, girasoles y leña; molino, panadería y tienda de semillas.

Uso: python3 -I scripts/py/d9_plano.py  ->  src/game/d9.json

Leyenda del plano:
  .  hierba            ,  hierba con flores    y  rastrojo (trigo segado)  :  camino de tierra
  =  adoquín gris      _  losas del andén      |  vía                   w  trigal (no se pisa)
  R  surcos con roya (conflicto «roya»)        u  girasoles             T  borde de árboles y setos
  #  huella de edificio  n  árbol  f  valla de troncos  Y  espantapájaros  g  gavilla de trigo
  h  paca de paja      x  sacos de grano       c  carro de grano        P  pozo        G  monumento de la espiga
  k  sacos repartidos (si se destapa la báscula)  j  aviso de deudor (si se multa)
  l  farola            *  arbusto con flores   B  banco                 q  barril con flores
  Z  tablón de anuncios  A  aguja de la vía    V  verja de salida
"""
import json

W, H = 60, 48
g = [['.'] * W for _ in range(H)]


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c


def rect(x, y, w, h, c):
    for j in range(y, y + h):
        for i in range(x, x + w): put(i, j, c)


# ---------------------------------------------------------------- bordes, vía, andén, aguja y verja
rect(0, 0, W, 2, 'T'); rect(0, 0, 1, H, 'T'); rect(0, H - 1, W, 1, 'T'); rect(58, 0, 2, H, 'T')
rect(57, 0, 1, H, '|')
rect(54, 2, 3, 9, '_')
put(56, 11, 'A'); put(55, 11, ':')
rect(55, 12, 2, 34, ':')
put(56, 46, 'V'); put(57, 46, 'V'); put(55, 46, 'T')
rect(56, 47, 2, 1, ':')

# ---------------------------------------------------------------- trigales del norte (la parte de abajo del
# central ya está segada, con gavillas) y caminos de tierra entre ellos
rect(1, 2, 12, 8, 'w'); rect(17, 2, 11, 8, 'w'); rect(32, 2, 11, 8, 'w')
for x0 in (14, 29, 44): rect(x0, 2, 2, 9, ':')
rect(17, 7, 11, 3, 'y')
for (x, y) in [(18, 8), (24, 7), (26, 9), (20, 7)]: put(x, y, 'g')
for (x, y) in [(6, 4), (22, 4), (37, 5)]: put(x, y, 'Y')
rect(4, 9, 5, 1, 'R')                                        # surcos de la orilla de la parcela de {a}
for (x0, x1, hueco) in ((1, 12, (5, 6, 7)), (17, 27, (21, 22, 23)), (32, 42, (36, 37))):
    for x in range(x0, x1 + 1):
        if x not in hueco: put(x, 10, 'f')
for (x, y) in [(13, 4), (16, 6), (28, 3), (31, 8), (43, 6)]: put(x, y, 'n')

# ---------------------------------------------------------------- caminos de adoquín
rect(1, 11, 54, 2, '=')
rect(14, 13, 2, 33, '='); rect(44, 13, 2, 33, '=')
rect(1, 29, 54, 2, '=')
rect(1, 36, 45, 2, '=')
rect(14, 43, 32, 2, '=')

# ---------------------------------------------------------------- plaza del Salón Cívico
rect(16, 13, 28, 16, '=')
rect(16, 13, 8, 2, ',')                                      # franja de flores detrás de los puestos
rect(16, 24, 6, 5, '.'); rect(38, 22, 6, 7, '.')             # jardines (la plaza no es un mar de losas)
for (x, y) in [(17, 25), (20, 27), (39, 23), (42, 25), (40, 27)]: put(x, y, 'n')
for (x, y) in [(19, 24), (43, 28), (16, 28)]: put(x, y, '*')
rect(35, 22, 4, 5, '.'); rect(22, 26, 3, 3, ','); rect(16, 20, 1, 2, '.')   # parterres del monumento y la fuente
for (x, y) in [(35, 22), (38, 26), (38, 22)]: put(x, y, '*')
put(23, 27, 'n')
put(23, 21, 'P'); put(36, 25, 'G')
for (x, y) in [(24, 26), (34, 27)]: put(x, y, 'B')
for (x, y) in [(24, 19), (35, 19), (16, 22), (43, 20), (26, 27), (33, 27), (14, 31), (45, 31), (14, 38), (45, 38)]: put(x, y, 'l')
for (x, y) in [(36, 18), (43, 18), (22, 19)]: put(x, y, 'q')
for (x, y) in [(41, 19), (42, 19), (17, 23)]: put(x, y, 'k')

# ---------------------------------------------------------------- oeste: granero rojo, silos, molino, trigal pequeño
rect(1, 19, 13, 2, ':'); rect(1, 27, 13, 2, ':')
for (x, y) in [(11, 15), (12, 17), (11, 20)]: put(x, y, 'h')
put(12, 22, 'n'); put(12, 25, 'c'); put(2, 27, 'x'); put(10, 27, 'x'); put(11, 27, 'j')
rect(1, 39, 12, 8, 'w'); rect(1, 38, 12, 1, 'f'); put(6, 42, 'Y'); put(13, 40, 'n'); put(13, 45, 'n')

# ---------------------------------------------------------------- este: girasoles y trigal del fondo
rect(47, 32, 7, 3, 'u')
rect(46, 37, 8, 1, 'f'); rect(46, 38, 8, 9, 'w'); put(50, 41, 'Y')
for (x, y) in [(47, 19), (53, 19), (53, 27), (46, 28), (52, 9), (48, 8)]: put(x, y, 'n')
put(53, 13, 'c'); put(46, 25, 'x')

# ---------------------------------------------------------------- abajo: casas en dos filas, flores y girasoles
for x in (21, 28, 34, 39): rect(x, 32, 1, 4, ',')
for x in (21, 27, 33, 39): rect(x, 39, 1, 4, ',')
rect(14, 45, 32, 2, ',')
for x in range(16, 44, 3): put(x, 46, 'u')

# ---------------------------------------------------------------- edificios (huellas): la puerta es una columna de la fila
# de abajo; «a» es el destino interior y «uso» lo que pasa al usarla
ED = [
    dict(id='granero', x=2, y=14, w=8, h=5, puerta=4, a='granero9'),
    dict(id='silos', x=2, y=22, w=9, h=5, puerta=4, uso='silos'),
    dict(id='ayto', x=25, y=14, w=10, h=5, puerta=4, ancho_puerta=2, uso='puerta_ayto'),
    dict(id='coop', x=37, y=14, w=6, h=4, puerta=3, a='coop9'),
    dict(id='pan', x=47, y=14, w=6, h=4, puerta=3, a='pan9'),
    dict(id='semillas', x=47, y=22, w=6, h=4, puerta=3, a='semillas9'),
    dict(id='molino', x=2, y=32, w=8, h=4, puerta=4, a='molino9'),
    dict(id='casa0', x=16, y=32, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='acogida', x=22, y=32, w=6, h=4, puerta=3, a='acogida9'),
    dict(id='casa1', x=29, y=32, w=5, h=4, puerta=2, a='casa9b'),
    dict(id='casa2', x=35, y=32, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa3', x=40, y=32, w=4, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa4', x=16, y=39, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa5', x=22, y=39, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa6', x=28, y=39, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa7', x=34, y=39, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa8', x=40, y=39, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='estacion', x=48, y=3, w=6, h=4, puerta=2, uso='estacion'),
]
CASAS = ['casa0', 'casa2', 'casa3', 'casa4', 'casa5', 'casa6', 'casa7', 'casa8', 'casa1']
for e in ED:
    rect(e['x'], e['y'], e['w'], e['h'], '#')
    if e['id'] != 'estacion': rect(e['x'], e['y'] - 1, e['w'], 1, '#')     # el tejado tapa la fila de detrás

# puestos del Mercado de Semillas (toldo verde y blanco): fila de arriba libre para quien vende
PUESTOS = [dict(x=16, y=15, w=4), dict(x=20, y=15, w=4)]
for p in PUESTOS:
    rect(p['x'], p['y'] + 1, p['w'], 1, '#')
put(17, 19, 'Z'); put(18, 19, 'Z')

# ---------------------------------------------------------------- puntos con nombre (rutinas, Cosecha, entrada)
def frente(id_, dy=1):
    e = next(e for e in ED if e['id'] == id_)
    return [e['x'] + e['puerta'], e['y'] + e['h'] - 1 + dy]

P = {
    'entrada': [55, 4, 'down'],
    'estacion9': [55, 7, 'left'],
    'ayto_puerta': [31, 20, 'down'],
    'plaza9_agente': [28, 26, 'up'],
    'campo_capataz': [22, 11, 'up'],
    'siega_1': [19, 8, 'up'],
    'siega_2': [25, 8, 'up'],
    'siega_3': [22, 9, 'up'],
    'campo_1': [10, 11, 'up'],
    'campo_2': [35, 11, 'up'],
    'campo_3': [40, 12, 'up'],
    'campo_4': [7, 37, 'down'],
    'silo_1': [6, 27, 'up'],
    'silo_2': [9, 28, 'left'],
    'granero_1': [4, 20, 'up'],
    'mercado_puesto': [17, 15, 'down'],
    'mercado_2': [18, 18, 'up'],
    'mercado_3': [22, 18, 'up'],
    'plaza9_2': [33, 24, 'left'],
    'plaza9_3': [20, 22, 'right'],
    'plaza9_4': [26, 25, 'up'],
    'plaza9_5': [36, 27, 'left'],
    'plaza9_6': [42, 21, 'left'],
    'pozo_1': [24, 21, 'left'],
    'girasol_1': [50, 35, 'up'],
    'pan_fuera': [51, 18, 'down'],
    'cosecha_alcalde': [30, 20, 'down'],
    'cosecha_fila': [30, 25, 'up'],
    'cosecha_jugador': [29, 23, 'up'],
    'tarima': [27, 21],
}
for k, cid in enumerate(CASAS):
    x, y = frente(cid); P[f'casa9_{k}'] = [x + (1 if k % 2 else -1), y, 'down']

for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert g[y][x] in '.,:=_y', (k, x, y, g[y][x])

# ---------------------------------------------------------------- todo lo pisable conectado con la entrada
SOLIDO = set('T|#wRunfYghxcPGlBqZAV*')            # «k» y «j» solo estorban cuando se ven
def vecinos(x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H: yield nx, ny
def libre(x, y): return g[y][x] not in SOLIDO and g[y][x] not in 'kj'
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
for x in range(4, 9): assert any((x + dx, 9 + dy) in vistos for dx, dy in ((0, 1), (1, 0), (-1, 0))) or x in (4, 8), ('roya sin acceso', x)
islas = [(x, y) for y in range(H) for x in range(W) if libre(x, y) and (x, y) not in vistos]
print('islas', islas)
for (x, y) in islas:
    if g[y][x] in '.,': g[y][x] = '*'

json.dump({'w': W, 'h': H, 'plano': [''.join(r) for r in g], 'edificios': ED, 'puestos': PUESTOS, 'casas': CASAS, 'puntos': P},
          open('src/game/d9.json', 'w'), indent=1, ensure_ascii=False)
print('\n'.join(''.join(r) for r in g))
