"""Plano de la Arena del bosque (lámina ARENA-bosque.png del propietario) en una rejilla de 64x36 casillas.

Uso: python3 -I scripts/py/arena_plano.py  →  src/game/arena-bosque.txt
1 casilla ≈ 26 px de la lámina. La simulación (src/game/arena.ts) y el arte del suelo
(scripts/py/arte_arena.py) leen el mismo plano.

Leyenda: . hierba  , flores  = camino  p plaza  ~ agua  w cascada  X puente  D muelle  _ muro de bancal
H escalera  M peñasco  o roca  T árbol  P pino  B abedul  b arbusto  * bayas  j juncos
C cornucopia  S puesto  L farol  F jardinera  R menhir  c cueva  l farolillo
"""
import random

W, H = 64, 36
g = [['.'] * W for _ in range(H)]
rnd = random.Random(1201)

def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c
def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)
def hseg(y, x0, x1, c='='): rect(min(x0, x1), y, max(x0, x1), y, c)
def vseg(x, y0, y1, c='='): rect(x, min(y0, y1), x, max(y0, y1), c)
def at(x, y): return g[y][x] if 0 <= x < W and 0 <= y < H else '#'

# ------------------------------------------------------------------ agua: lago, estanques, arroyos y cascadas
def mancha(cx, cy, rx, ry, c, ruido=0.18, sem=0):
    r = random.Random(sem)
    for y in range(int(cy - ry - 2), int(cy + ry + 3)):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d < 1 + r.uniform(-ruido, ruido): put(x, y, c)

mancha(53.5, 6, 9.5, 4.6, '~', 0.12, 3)                    # lago del noreste
mancha(47.5, 9.5, 2.6, 1.6, '~', 0.1, 4)
rect(51, 4, 56, 7, '.'); put(50, 5, '.'); put(57, 6, '.'); put(52, 8, '.'); put(55, 3, '.')   # isla
# arroyo de la cascada del oeste (de la cueva al borde sur)
cauce = [(9, y) for y in range(9, 18)] + [(9, 18), (10, 18)] + [(10, y) for y in range(19, 27)] + [(11, y) for y in range(27, 36)]
for (x, y) in cauce: put(x, y, 'w' if y in (10, 11, 13, 14, 21, 22, 25, 29, 30, 33, 34, 35) else '~')
for (x, y) in [(8, 12), (8, 15), (11, 20), (11, 24), (10, 30), (12, 28)]: put(x, y, '~')
# marisma del sur: estanque y arroyo serpenteante
mancha(26.5, 27.5, 2.8, 1.4, '~', 0.2, 7)
riachuelo = ([(37, y) for y in range(25, 28)] + [(x, 27) for x in range(37, 41)] + [(40, y) for y in range(27, 30)] +
             [(x, 29) for x in range(40, 47)] + [(46, 30)] + [(x, 30) for x in range(46, 55)] + [(55, y) for y in range(27, 31)] +
             [(x, 27) for x in range(55, 59)] + [(58, 26)])
for (x, y) in riachuelo: put(x, y, '~')
mancha(58.5, 26, 1.6, 1.1, '~', 0.1, 8)
for y in (33, 34, 35):
    for x in (29, 30, 31): put(x, y, 'w' if y > 33 else '~')   # cascada del sur, junto a la escalera

# ------------------------------------------------------------------ peñascos: cueva, gargantas, borde sur
rect(3, 1, 11, 6, 'M'); put(2, 3, 'M'); put(12, 2, 'M'); rect(12, 4, 13, 6, 'M')
for (x0, y0, x1, y1) in [(5, 9, 8, 17), (10, 9, 12, 17), (6, 19, 9, 26), (11, 19, 13, 26), (8, 27, 10, 33), (12, 27, 14, 33)]:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if at(x, y) == '.' and rnd.random() < 0.82: put(x, y, 'M')
for x in range(W):
    for y in (34, 35):
        if at(x, y) == '.': put(x, y, 'M')
put(7, 5, 'c'); put(6, 5, 'l'); put(8, 5, 'l')

# ------------------------------------------------------------------ caminos (1 casilla) y plaza
vseg(32, 6, 12); vseg(32, 23, 33)                          # eje norte-sur
hseg(9, 7, 42); vseg(7, 6, 9)                              # camino alto, desde la cueva
hseg(12, 21, 49); hseg(24, 21, 60); vseg(21, 4, 30); vseg(42, 3, 33)
hseg(18, 4, 23); hseg(18, 41, 49)                          # brazos de la plaza
vseg(13, 9, 30); vseg(4, 18, 30); hseg(30, 4, 31)
vseg(49, 11, 20); hseg(20, 49, 60); vseg(60, 20, 31); hseg(31, 45, 60); hseg(28, 42, 45); vseg(45, 28, 31)
hseg(3, 42, 44); hseg(15, 13, 21); hseg(15, 42, 49)
rect(24, 13, 40, 22, 'p')
# puentes y muelle
for (x, y) in [(9, 18), (10, 18), (40, 24), (37, 24), (45, 30), (55, 31), (55, 24), (60, 26), (60, 27)]:
    if at(x, y) in '=~w': put(x, y, 'X')
rect(8, 18, 10, 18, 'X')
vseg(49, 9, 10, 'D'); put(48, 9, 'D'); put(50, 9, 'D')

# ------------------------------------------------------------------ plaza de la cornucopia
rect(29, 14, 35, 16, 'C'); rect(25, 15, 28, 16, 'S'); rect(36, 15, 39, 16, 'S')
for (x, y) in [(24, 13), (28, 13), (36, 13), (40, 13), (24, 19), (40, 19), (28, 22), (36, 22)]: put(x, y, 'L')
rect(26, 19, 27, 19, 'F'); rect(37, 19, 38, 19, 'F')

# ------------------------------------------------------------------ círculo de menhires
for x in range(29, 36):
    for y in range(1, 6): put(x, y, ',' if (x + y) % 3 == 0 else '.')
for (x, y) in [(29, 3), (30, 1), (32, 0), (34, 1), (35, 3), (29, 5), (35, 5)]: put(x, y, 'R')

# ------------------------------------------------------------------ bancales: muro al sur de los bloques, con escaleras en los cruces
def es_camino(c): return c in '=pXHD'
for y in range(1, H - 1):
    for x in range(1, W - 1):
        if at(x, y) == '.' and es_camino(at(x, y + 1)) and at(x, y + 1) != 'p' and rnd.random() < 0.8: put(x, y, '_')
for (x, y) in [(32, 6), (32, 7), (7, 6), (7, 7), (21, 5), (42, 4), (32, 32), (32, 33), (13, 10), (4, 19), (60, 21), (45, 29), (49, 12)]:
    if es_camino(at(x, y)): put(x, y, 'H')

# ------------------------------------------------------------------ vegetación por zonas
def zona(x, y):
    if 50 <= x <= 57 and 3 <= y <= 8: return 'isla'
    if y <= 7 and 22 <= x <= 41: return 'pinar'
    if 50 <= x <= 62 and 12 <= y <= 20: return 'abedular'
    if y >= 25 and 14 <= x <= 61: return 'marisma'
    if x <= 3 or x >= 61 or y <= 1: return 'borde'
    return 'bosque'
for y in range(H):
    for x in range(W):
        if at(x, y) != '.': continue
        z = zona(x, y); r = rnd.random()
        cerca_camino = any(es_camino(at(x + dx, y + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
        if z == 'isla':
            c = 'T' if (x, y) in ((53, 4), (55, 6)) else 'o' if (x, y) in ((51, 6), (56, 4), (54, 7)) else ',' if r < 0.4 else '.'
        elif z == 'pinar':
            c = 'P' if r < (0.35 if cerca_camino else 0.7) else 'b' if r < 0.78 else ','
        elif z == 'abedular':
            c = 'B' if r < (0.2 if cerca_camino else 0.42) else ',' if r < 0.7 else 'o' if r < 0.74 else '.'
        elif z == 'marisma':
            c = 'j' if r < 0.22 else ',' if r < 0.42 else 'T' if r < (0.47 if cerca_camino else 0.55) else 'o' if r < 0.58 else 'b' if r < 0.64 else '.'
        elif z == 'borde':
            c = 'P' if r < 0.45 else 'T'
        else:
            c = 'T' if r < (0.28 if cerca_camino else 0.55) else 'b' if r < 0.66 else 'o' if r < 0.70 else ',' if r < 0.82 else '.'
        put(x, y, c)
# juncos a la orilla del agua; bayas repartidas (la semilla de cada edición elige cuáles dan fruto)
for y in range(H):
    for x in range(W):
        if at(x, y) in '.,b' and any(at(x + dx, y + dy) == '~' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) and rnd.random() < 0.6: put(x, y, 'j')
bayas = 0
for y in range(2, H - 2):
    for x in range(2, W - 2):
        if at(x, y) == 'b' and rnd.random() < 0.45: put(x, y, '*'); bayas += 1
# el borde siempre es bosque cerrado
for x in range(W):
    for y in (0,):
        if at(x, y) not in 'RM': put(x, y, 'P' if x % 3 else 'T')
for y in range(H):
    for x in (0, W - 1):
        if at(x, y) not in 'M~w': put(x, y, 'T' if y % 2 else 'P')

# ------------------------------------------------------------------ comprobación: todo lo pisable conectado
PISA = set('.,=pXHDjb*')
ini = (32, 20)
CONV = {'_': 'H', 'T': '.', 'P': '.', 'B': '.', 'o': '.', 'M': '.'}
def alcanzables():
    vis = {ini}; pila = [ini]
    while pila:
        x, y = pila.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in vis and at(*n) in PISA: vis.add(n); pila.append(n)
    return vis
abiertos = 0
while True:
    vis = alcanzables()
    sueltas = [(x, y) for y in range(H) for x in range(W) if at(x, y) in PISA and (x, y) not in vis and zona(x, y) != 'isla']
    if not sueltas: break
    # del hueco suelto al bosque conectado por el camino que menos obstáculos rompe (prefiere escaleras en los muros)
    from collections import deque
    s0 = sueltas[0]; prev = {s0: None}; dq = deque([(0, s0)]); coste = {s0: 0}; fin = None
    while dq:
        cst, (x, y) = dq.popleft()
        if cst > coste[(x, y)]: continue
        if (x, y) in vis: fin = (x, y); break
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy); c = at(*n)
            if c == '#' or n[0] <= 1 or n[0] >= W - 2 or n[1] <= 1 or n[1] >= H - 2: continue
            if c in PISA: w = 0
            elif c == '_': w = 1
            elif c in 'TPBo': w = 3
            else: continue
            if n not in coste or cst + w < coste[n]:
                coste[n] = cst + w; prev[n] = (x, y)
                (dq.appendleft if w == 0 else dq.append)((cst + w, n))
    if fin is None:
        for (x, y) in prev:
            if at(x, y) in PISA: put(x, y, 'T')
        continue
    n = fin
    while n is not None:
        if at(*n) in CONV and at(*n) not in PISA: put(*n, CONV[at(*n)]); abiertos += 1
        n = prev[n]
sueltas = []
vis = alcanzables()
agua_accesible = sum(1 for (x, y) in vis if any(at(x + dx, y + dy) == '~' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))))
open('src/game/arena-bosque.txt', 'w').write('\n'.join(''.join(f) for f in g) + '\n')
print('plano', W, 'x', H, '· bayas', bayas, '· orillas accesibles', agua_accesible, '· pasos abiertos', abiertos)
