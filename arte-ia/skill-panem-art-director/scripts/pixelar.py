#!/usr/bin/env python3
"""Convierte una imagen GENERADA sobre fondo blanco en pixel art nativo de estilo DS (solo procesa).

  $PY -I pixelar.py ENTRADA.png SALIDA.png --ancho 64 [--alto auto] [--paleta ~/PanemArte/paletas/pokeds.png]
        [--colores 16] [--sin-contorno] [--fondo-tol 28] [--min-mancha 0.02] [--vista 3]

Pasos (ESTILO_POKEMON.md §6):
 1. Fondo: relleno desde los bordes de todo lo casi blanco (tolerancia --fondo-tol) -> transparente.
 2. Restos: se quedan solo las manchas opacas de al menos --min-mancha del área de la mayor.
 3. Rejilla nativa: recorte al contenido y reducción a --ancho px (alto proporcional) por MODA de color de
    cada celda (no promedia: no salen colores sucios ni bordes difuminados).
 4. Paleta: cuantización a la paleta maestra sin tramado, limitada a --colores por sprite.
 5. Contorno: 1 px con el tono más oscuro vecino (o el oscuro de la paleta) alrededor de la silueta.
 6. Alfa duro (0/255). Guarda SALIDA (nativo) y SALIDA_x3.png para revisar.
"""
import argparse, os
from collections import Counter, deque
from PIL import Image
import numpy as np

H = os.path.expanduser


def quitar_fondo(a, tol):
    h, w = a.shape[:2]
    rgb = a[..., :3].astype(int)
    claro = (rgb.min(axis=2) >= 255 - tol) & (rgb.max(axis=2) - rgb.min(axis=2) <= tol)
    fondo = np.zeros((h, w), bool)
    q = deque([(y, x) for x in range(w) for y in (0, h - 1)] + [(y, x) for y in range(h) for x in (0, w - 1)])
    while q:
        y, x = q.popleft()
        if 0 <= y < h and 0 <= x < w and not fondo[y, x] and claro[y, x]:
            fondo[y, x] = True
            q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    alfa = np.where(fondo, 0, 255)
    if a.shape[2] == 4:
        alfa = np.minimum(alfa, np.where(a[..., 3] > 127, 255, 0))
    return alfa.astype(np.uint8)


def quitar_restos(alfa, frac):
    from scipy.ndimage import label
    lab, n = label(alfa > 0)
    if n <= 1:
        return alfa
    areas = np.bincount(lab.ravel())[1:]
    keep = {i + 1 for i, s in enumerate(areas) if s >= areas.max() * frac}
    return np.where(np.isin(lab, list(keep)), alfa, 0).astype(np.uint8)


def reducir_moda(im, aw, ah):
    """Cada celda nativa toma su color más frecuente entre los píxeles opacos (transparente si casi vacía)."""
    a = np.asarray(im)
    h, w = a.shape[:2]
    out = Image.new("RGBA", (aw, ah), (0, 0, 0, 0))
    px = out.load()
    for j in range(ah):
        y0, y1 = int(j * h / ah), max(int(j * h / ah) + 1, int((j + 1) * h / ah))
        for i in range(aw):
            x0, x1 = int(i * w / aw), max(int(i * w / aw) + 1, int((i + 1) * w / aw))
            c = a[y0:y1, x0:x1].reshape(-1, 4)
            op = c[c[:, 3] > 0]
            if len(op) < len(c) * 0.45:
                continue
            q = (op[:, :3] // 8) * 8 + 4   # agrupa tonos casi iguales antes de votar
            k = Counter(map(tuple, q)).most_common(1)[0][0]
            sel = op[(q == k).all(axis=1)][:, :3].mean(axis=0)
            px[i, j] = (*map(int, sel), 255)
    return out


def limpiar_motas(im, pasadas=2):
    """Píxel opaco cuyo color no comparte con ninguno de sus 4 vecinos -> toma el color mayoritario vecino."""
    a = np.asarray(im).copy()
    h, w = a.shape[:2]
    for _ in range(pasadas):
        b = a.copy(); cambios = 0
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if a[y, x, 3] == 0:
                    continue
                vec = [tuple(a[y + dy, x + dx]) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)) if a[y + dy, x + dx, 3]]
                if len(vec) == 4 and tuple(a[y, x]) not in vec:
                    c = Counter(vec).most_common(1)[0]
                    if c[1] >= 2:
                        b[y, x] = c[0]; cambios += 1
        a = b
        if not cambios:
            break
    return Image.fromarray(a)


def aplanar(im, pasadas):
    """Filtro de mayoría 3x3 sobre zonas interiores: deja superficies planas como el pixel art de DS."""
    a = np.asarray(im).copy()
    h, w = a.shape[:2]
    for _ in range(pasadas):
        b = a.copy()
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                v = a[y - 1:y + 2, x - 1:x + 2].reshape(-1, 4)
                if (v[:, 3] == 0).any():
                    continue
                c, k = Counter(map(tuple, v)).most_common(1)[0]
                if k >= 5:
                    b[y, x] = c
        a = b
    return Image.fromarray(a)


def cuantizar(im, paleta, n):
    pal = np.asarray(Image.open(H(paleta)).convert("RGB")).reshape(-1, 3).astype(int)
    a = np.asarray(im).copy()
    op = a[..., 3] > 0
    rgb = a[..., :3][op].astype(int)
    d = ((rgb[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2)
    idx = d.argmin(axis=1)
    uso = Counter(idx.tolist())
    if len(uso) > n:   # se queda con los n más usados y reasigna el resto al más cercano de esos
        top = np.array([i for i, _ in uso.most_common(n)])
        d2 = ((rgb[:, None, :] - pal[top][None, :, :]) ** 2).sum(axis=2)
        idx = top[d2.argmin(axis=1)]
    a[..., :3][op] = pal[idx]
    return Image.fromarray(a), pal


def contorno(im, pal):
    a = np.asarray(im).copy()
    op = a[..., 3] > 0
    lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
    oscuro = min(pal.tolist(), key=lum)
    h, w = op.shape
    borde = np.zeros_like(op)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s = np.zeros_like(op)
        s[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = op[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
        borde |= op & ~s   # píxel opaco con un vecino transparente
    a[borde, :3] = oscuro
    return Image.fromarray(a)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada"); ap.add_argument("salida")
    ap.add_argument("--ancho", type=int, default=0, help="ancho nativo final; 0 = el que salga de --celda")
    ap.add_argument("--celda", type=int, default=8, help="tamaño del píxel del generador (pixel-art-xl ~8)")
    ap.add_argument("--alto", default="auto")
    ap.add_argument("--paleta", default="~/PanemArte/paletas/pokeds.png")
    ap.add_argument("--colores", type=int, default=16)
    ap.add_argument("--sin-contorno", action="store_true")
    ap.add_argument("--fondo-tol", type=int, default=28)
    ap.add_argument("--min-mancha", type=float, default=0.02)
    ap.add_argument("--vista", type=int, default=3)
    ap.add_argument("--mascara", help="guía de forma: se borra todo lo que quede fuera de su silueta")
    ap.add_argument("--mascara-margen", type=float, default=0.006)
    ap.add_argument("--plano-arriba", type=float, default=0, help="aplana solo la franja superior (tejado), fracción de la altura")
    ap.add_argument("--plano", type=int, default=0, help="pasadas del filtro de mayoría 3x3 (superficies planas)")
    a = ap.parse_args()
    im = Image.open(H(a.entrada)).convert("RGBA")
    arr = np.asarray(im).copy()
    alfa = quitar_fondo(arr, a.fondo_tol)
    if a.mascara:   # solo vale lo que cae dentro de la silueta de la guía (fuera: sombras, caminos, arbustos)
        g = np.asarray(Image.open(H(a.mascara)).convert("L").resize(im.size, Image.NEAREST)) < 245
        from scipy.ndimage import binary_dilation
        g = binary_dilation(g, iterations=max(1, int(a.mascara_margen * im.width)))
        yy = np.nonzero(g.any(axis=1))[0]
        if len(yy):   # deja subir chimeneas por encima de la silueta
            top = yy[0]; g[max(0, top - int(0.08 * im.height)):top, :] |= g[top:top + 1, :]
        alfa = np.where(g, alfa, 0).astype(np.uint8)
    alfa = quitar_restos(alfa, a.min_mancha)
    arr[..., 3] = alfa
    im = Image.fromarray(arr)
    if a.celda > 1:   # primero a la rejilla real del generador (sin interpolar), luego recorte
        im = reducir_moda(im, im.width // a.celda, im.height // a.celda)
    im = im.crop(im.getbbox())
    if a.ancho and a.ancho != im.width:
        ah = round(im.height * a.ancho / im.width) if a.alto == "auto" else int(a.alto)
        nat = reducir_moda(im, a.ancho, ah)
    else:
        nat = im
    nat, pal = cuantizar(nat, a.paleta, a.colores)
    nat = limpiar_motas(nat)
    if a.plano:
        nat = aplanar(nat, a.plano)
    if a.plano_arriba:   # solo el tejado (parte de arriba): superficies limpias sin tocar puerta ni ventanas
        corte = int(nat.height * a.plano_arriba)
        arriba = aplanar(limpiar_motas(nat.crop((0, 0, nat.width, corte + 1)), 3), 2)
        nat.paste(arriba.crop((0, 0, nat.width, corte)), (0, 0))
    if not a.sin_contorno:
        nat = contorno(nat, pal)
    nat.save(a.salida)
    base, ext = os.path.splitext(a.salida)
    nat.resize((nat.width * a.vista, nat.height * a.vista), Image.NEAREST).save(f"{base}_x{a.vista}{ext}")
    print(f"{a.salida}: {nat.width}x{nat.height}, colores={len(nat.getcolors(4096) or []) - 1}")


if __name__ == "__main__":
    main()
