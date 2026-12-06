"""Plano del Distrito 10 (60 x 48 casillas), compartido por el arte (arte_d10.py) y el juego
(src/world/distritos.ts). Sigue la fila 1 de D10-ganaderia.png: pasto seco con vacas, artemisas y pinos
detrás de la cancela del rancho; pueblo amurallado de piedra con puerta de torres y estandartes; plaza
con el Ayuntamiento de cúpula verde y el mosaico del toro; casas de piedra y chapa azul en terrazas con
escaleras; corrales, establo y granero de lana al oeste; picadero con dianas y la vía al este.

Uso: python3 -I scripts/py/d10_plano.py  ->  src/game/d10.json

Leyenda del plano:
  .  hierba            ,  hierba con flores    y  pasto seco           :  camino de tierra
  =  losas del pueblo  _  losas del andén      |  vía                  e  escalones de piedra
  r  arena del picadero  m  mosaico del toro   W  muro de piedra       #  huella de edificio
  T  borde de rocas y árboles  H  torres de la puerta de la muralla    n  árbol     p  pino
  s  artemisa          M  roca grande          f  valla de madera      K  cancela del rancho
  X  valla nueva del Capitolio (conflicto «pasto»)                     v  vaca      E  vaca enferma
  h  paca de heno      c  comedero (trabajo)   a  abrevadero con bomba l  farola    *  arbusto con flores
  B  banco             q  barril con flores    Z  tablón de anuncios   O  diana     o  valla de saltos
  S  estandarte        A  aguja de la vía      V  verja de salida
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

# ---------------------------------------------------------------- pasto seco del norte, cancela del rancho
rect(1, 2, 46, 6, 'y')
rect(23, 3, 2, 5, ':')                                        # camino que sube al pasto
rect(1, 8, 46, 1, 'f')
for x in (22, 23, 24, 25): put(x, 8, 'K')
for x in (3, 8, 13, 17, 30, 40, 44): put(x, 2, 'p')
for (x, y) in [(5, 5), (10, 7), (15, 4), (19, 7), (28, 6), (33, 3), (41, 7), (44, 4), (9, 3), (27, 3), (2, 7), (38, 3), (31, 7)]: put(x, y, 's')
for (x, y) in [(7, 6), (14, 7), (19, 4), (29, 4), (40, 5), (43, 7)]: put(x, y, 'v')
rect(36, 2, 1, 6, 'X')                                        # la valla nueva corta el prado comunal
# franja entre el pasto y la muralla
for (x, y) in [(2, 10), (9, 11), (16, 10), (33, 10), (41, 11), (45, 10), (6, 12), (19, 11)]: put(x, y, 'n')
put(11, 10, 'M'); put(38, 11, 'M'); put(29, 10, 'M'); put(44, 12, 'M')

# ---------------------------------------------------------------- muralla: puerta de torres al norte, portillos
rect(12, 13, 36, 1, 'W'); rect(12, 13, 1, 34, 'W'); rect(47, 13, 1, 34, 'W')
rect(21, 12, 2, 2, 'H'); rect(25, 12, 2, 2, 'H')
rect(23, 9, 2, 5, ':')                                        # del rancho al arco de la muralla
for y in (37, 38): put(12, y, '='); put(47, y, '=')            # portillos del oeste y del este (calle de abajo)
for y in (17, 18): put(47, y, '=')                             # portillo del este (plaza)

# ---------------------------------------------------------------- pueblo: plaza de losas y terrazas
rect(13, 14, 34, 17, '=')
rect(13, 31, 34, 1, 'W')                                      # muro de la terraza
for x0 in (18, 32, 45):
    rect(x0, 31, 2, 1, 'e')                                   # escaleras
rect(13, 37, 34, 2, '=')                                      # calle de abajo
rect(13, 44, 34, 2, '=')                                      # calle del fondo
rect(13, 46, 34, 1, ',')
for x0 in (18, 32, 45): rect(x0, 32, 2, 5, '=')                # bajadas de las escaleras a la calle
for x in (18, 24, 29, 35, 41): rect(x, 39, 1, 5, ',')          # pasos de hierba y flores entre las casas de abajo
rect(28, 22, 6, 2, 'm')                                       # mosaico del toro delante del Ayuntamiento
# jardincillos de hierba con árboles y flores (la plaza no es un mar de losas)
rect(13, 14, 12, 2, '.'); rect(13, 26, 6, 5, '.'); rect(41, 27, 6, 4, '.'); rect(36, 19, 2, 2, '.')
rect(13, 32, 5, 1, ','); rect(41, 46, 6, 1, ',')
rect(23, 14, 2, 2, '=')
for (x, y) in [(14, 14), (18, 14), (25, 14), (14, 28), (17, 29), (43, 28), (45, 29)]: put(x, y, 'n')
for (x, y) in [(16, 27), (41, 30), (36, 19), (20, 15)]: put(x, y, '*')

# ---------------------------------------------------------------- oeste: establo, corral, granero de lana
rect(1, 19, 11, 2, ':')
rect(1, 21, 11, 1, 'f'); rect(1, 31, 11, 1, 'f'); rect(1, 21, 1, 11, 'f'); rect(11, 21, 1, 11, 'f')
put(6, 21, ':')                                               # entrada al corral
for (x, y) in [(3, 23), (8, 23), (4, 28)]: put(x, y, 'v')
put(8, 27, 'E')
put(5, 25, 'c'); put(6, 25, 'c')
put(9, 29, 'a'); put(2, 30, 'h'); put(10, 22, 'h')
rect(1, 37, 11, 2, ':')
for (x, y) in [(3, 41), (4, 41), (8, 45)]: put(x, y, 'h')
for (x, y) in [(2, 45), (10, 40), (1, 43)]: put(x, y, 'n')
put(6, 43, 'v'); put(9, 43, 'a')

# ---------------------------------------------------------------- este: camino al andén, picadero
rect(48, 17, 7, 2, ':')
rect(48, 37, 7, 2, ':')
rect(48, 21, 7, 1, 'f'); rect(48, 30, 7, 1, 'f'); rect(48, 21, 1, 10, 'f'); rect(54, 21, 1, 10, 'f')
rect(49, 22, 5, 8, 'r'); put(51, 30, 'r')
for x in (49, 51, 53): put(x, 22, 'O')
put(50, 24, 'S'); put(52, 26, 'o'); put(50, 28, 'o')
for (x, y) in [(49, 12), (53, 13), (50, 15), (52, 40), (49, 43), (53, 44), (48, 9), (52, 9)]: put(x, y, 'n')

# ---------------------------------------------------------------- edificios (huellas): la puerta es una columna de la fila
# de abajo; «a» es el destino interior y «uso» lo que pasa al usarla
ED = [
    dict(id='establo', x=2, y=14, w=8, h=5, puerta=4, a='establo10'),
    dict(id='esquileo', x=2, y=33, w=8, h=4, puerta=4, a='esquileo10'),
    dict(id='ayto', x=26, y=15, w=10, h=5, puerta=4, ancho_puerta=2, uso='puerta_ayto'),
    dict(id='vet', x=38, y=15, w=6, h=4, puerta=2, a='vet10'),
    dict(id='piensos', x=38, y=23, w=7, h=4, puerta=3, a='piensos10'),
    dict(id='casa0', x=13, y=33, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa1', x=20, y=33, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='acogida', x=25, y=33, w=6, h=4, puerta=3, a='acogida10'),
    dict(id='casa2', x=34, y=33, w=5, h=4, puerta=2, a='casa10b'),
    dict(id='casa3', x=40, y=33, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa4', x=13, y=40, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa5', x=19, y=40, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa6', x=25, y=40, w=4, h=4, puerta=1, uso='casa_cerrada'),
    dict(id='casa7', x=30, y=40, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa8', x=36, y=40, w=5, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='casa9', x=42, y=40, w=4, h=4, puerta=2, uso='casa_cerrada'),
    dict(id='picadero', x=48, y=33, w=6, h=4, puerta=3, a='picadero10'),
    dict(id='estacion', x=48, y=3, w=6, h=4, puerta=2, uso='estacion'),
]
CASAS = ['casa0', 'casa1', 'casa3', 'casa4', 'casa5', 'casa6', 'casa7', 'casa8', 'casa9', 'casa2']
for e in ED:
    rect(e['x'], e['y'], e['w'], e['h'], '#')
    if e['id'] != 'estacion': rect(e['x'], e['y'] - 1, e['w'], 1, '#')     # el tejado tapa la fila de detrás

# puestos de la quesería (tejadillo azul y toldo a rayas): fila de arriba libre para quien vende
PUESTOS = [dict(x=14, y=16, w=4), dict(x=19, y=16, w=4)]
for p in PUESTOS:
    rect(p['x'], p['y'] + 1, p['w'], 1, '#')
put(14, 21, 'Z'); put(15, 21, 'Z')
for (x, y) in [(16, 25), (22, 28), (40, 29)]: put(x, y, 'B')
for (x, y) in [(26, 22), (35, 22), (13, 14), (46, 14), (24, 19), (37, 21), (13, 30), (46, 30), (31, 36), (39, 36), (46, 39), (19, 30), (43, 30)]: put(x, y, 'l')
for (x, y) in [(20, 22), (34, 29), (44, 19), (13, 24), (25, 30), (46, 24)]: put(x, y, 'q')
put(46, 32, '*')

# ---------------------------------------------------------------- puntos con nombre (rutinas, Cosecha, entrada)
def frente(id_, dy=1):
    e = next(e for e in ED if e['id'] == id_)
    return [e['x'] + e['puerta'], e['y'] + e['h'] - 1 + dy]

P = {
    'entrada': [55, 4, 'down'],
    'estacion10': [55, 7, 'left'],
    'puerta_guarda': [22, 14, 'down'],
    'plaza10_agente': [28, 27, 'up'],
    'ayto_puerta': [32, 20, 'down'],
    'corral_capataz': [7, 20, 'down'],
    'plaza10_2': [33, 26, 'left'],
    'plaza10_3': [20, 24, 'right'],
    'plaza10_banco': [17, 25, 'left'],
    'plaza10_4': [24, 28, 'up'],
    'plaza10_5': [37, 28, 'left'],
    'plaza10_6': [43, 21, 'left'],
    'mercado_puesto': [15, 16, 'down'],
    'mercado_2': [16, 19, 'up'],
    'mercado_3': [21, 19, 'up'],
    'mercado_4': [24, 17, 'left'],
    'picadero_mentor': [51, 26, 'down'],
    'picadero_2': [50, 27, 'up'],
    'pasto_1': [8, 5, 'right'],
    'pasto_2': [16, 6, 'left'],
    'pasto_3': [26, 7, 'down'],
    'corral_1': [4, 25, 'right'],
    'corral_2': [7, 29, 'up'],
    'corral_3': [9, 24, 'left'],
    'muro_1': [30, 12, 'down'],
    'cosecha_alcalde': [30, 20, 'down'],
    'cosecha_fila': [30, 25, 'up'],
    'cosecha_jugador': [29, 23, 'up'],
    'tarima': [27, 21],
}
for k, cid in enumerate(CASAS):
    x, y = frente(cid); P[f'casa10_{k}'] = [x + (1 if k % 2 else -1), y, 'down']

for k, (x, y, *_ ) in P.items():
    if k == 'tarima': continue
    assert g[y][x] in '.,:=_erym', (k, x, y, g[y][x])

# ---------------------------------------------------------------- todo lo pisable conectado con la entrada
SOLIDO = set('T|W#HnpsMfKvEhcalBqZOoSAV*')
PASO = {(23, 8), (24, 8)}                                   # el hueco de la cancela
def vecinos(x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H: yield nx, ny
def libre(x, y): return (x, y) in PASO or g[y][x] not in SOLIDO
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
islas = [(x, y) for y in range(H) for x in range(W) if libre(x, y) and (x, y) not in vistos and g[y][x] != 'X']
print('islas', islas)
for (x, y) in islas:
    if g[y][x] in '.,y': g[y][x] = '*' if g[y][x] != 'y' else 's'

json.dump({'w': W, 'h': H, 'plano': [''.join(r) for r in g], 'edificios': ED, 'puestos': PUESTOS, 'casas': CASAS, 'puntos': P},
          open('src/game/d10.json', 'w'), indent=1, ensure_ascii=False)
print('\n'.join(''.join(r) for r in g))
