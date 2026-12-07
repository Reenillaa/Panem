#!/usr/bin/env python3
"""Integra piezas APROBADAS (generadas con IA) en el juego, respetando la huella del manifiesto.
Solo procesa imagen (recorte, escala entera, alineado, deteccion de ventanas encendidas); no dibuja nada.

  $PY -I integrar_arte.py APROBADO.json [--juego ~/Panem] [--simular]

APROBADO.json:
  {"grupo": "d12c",
   "piezas": {
     "casa1": {"src": "~/PanemArte/lotes/d12_edificios/casa_minera_a/casa_minera_a_s1200_v0.png",
               "escala": 1,          # ampliacion entera nearest (las salidas de lotes ya vienen x2)
               "puerta_x": 92,       # opcional: centro de la puerta en px de la imagen final -> manifiesto.puerta
               "chimenea_x": null,   # opcional: centro de la chimenea (px) -> manifiesto.chimenea (humo)
               "luces": "auto",      # "auto" (ventanas encendidas), "conservar" o lista [[x,y,r],...]
               "ancho": "huella"}    # "huella" (= w del manifiesto, centrado) o "propio"
   }}
Hace: copia de seguridad de lo sustituido en ~/PanemArte/respaldo/<fecha>/, escribe
public/arte/<grupo>/<id>.png optimizado, actualiza manifiesto.json (h, w, puerta, chimenea, luces) y deja
~/PanemArte/integracion/<grupo>_antes_despues.png para revisar.
"""
import argparse, datetime, json, os, shutil, sys
from PIL import Image
import numpy as np

H = os.path.expanduser
TILE = 40


def recortar(im):
    bb = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(bb) if bb else im


def luces_auto(im, radio=44, min_area=6):
    """Ventanas/lamparas encendidas: zonas de pixeles calidos y brillantes -> [x, y, r]."""
    from scipy.ndimage import label, find_objects, binary_dilation
    a = np.asarray(im.convert("RGBA")).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 128) & (r > 200) & (g > 150) & (b < 150) & (r - b > 70)
    lab, n = label(binary_dilation(m, iterations=3))   # une los cristales de una misma ventana
    lab = lab * m
    out = []
    for i, sl in enumerate(find_objects(lab), 1):
        if sl is None or (lab[sl] == i).sum() < min_area:
            continue
        ys, xs = np.nonzero(lab[sl] == i)
        out.append([int(xs.mean() + sl[1].start), int(ys.mean() + sl[0].start), radio])
    return out


def optimizar(im, dst):
    cols = im.getcolors(256 * 256)
    if cols and len(cols) <= 256:   # paleta indexada sin perdida (transparencia incluida)
        im.quantize(colors=len(cols), method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst, optimize=True)
        if Image.open(dst).convert("RGBA").tobytes() == im.tobytes():
            return
    im.save(dst, optimize=True)


def integrar(grupo_dir, pid, cfg, man, simular, avisos):
    src = Image.open(H(cfg["src"])).convert("RGBA")
    k = int(cfg.get("escala", 1))
    im = recortar(src)
    if k > 1:
        im = im.resize((im.width * k, im.height * k), Image.NEAREST)
    meta = dict(man.get(pid, {}))
    nuevo = pid not in man
    huella = meta.get("w") if cfg.get("ancho", "huella") == "huella" and meta.get("w") else im.width
    off = 0
    if im.width > huella:
        avisos.append(f"{pid}: la pieza mide {im.width}px y la huella {huella}px: sobresale "
                      f"{im.width - huella}px (se deja centrada; revisa o regenera mas estrecha)")
        huella = im.width
    else:
        off = (huella - im.width) // 2
    lienzo = Image.new("RGBA", (huella, im.height), (0, 0, 0, 0))
    lienzo.alpha_composite(im, (off, 0))
    meta["w"], meta["h"] = lienzo.width, lienzo.height
    if cfg.get("puerta_x") is not None:
        meta["puerta"] = int((cfg["puerta_x"] * 1 + off) // TILE)
    if "chimenea_x" in cfg:
        meta["chimenea"] = None if cfg["chimenea_x"] is None else int((cfg["chimenea_x"] + off) // TILE)
    lz = cfg.get("luces", "auto")
    if lz == "auto":
        meta["luces"] = luces_auto(lienzo)
    elif isinstance(lz, list):
        meta["luces"] = lz
    if not meta.get("luces"):
        meta.pop("luces", None)
    if meta.get("casillas") and meta["w"] != meta["casillas"] * TILE:
        avisos.append(f"{pid}: ancho {meta['w']} != casillas {meta['casillas']} x {TILE}")
    if "puerta" in meta and meta.get("casillas") and not 0 <= meta["puerta"] < meta["casillas"]:
        avisos.append(f"{pid}: puerta {meta['puerta']} fuera de la huella")
    dst = os.path.join(grupo_dir, f"{pid}.png")
    antes = Image.open(dst).convert("RGBA") if os.path.exists(dst) else None
    if not simular:
        optimizar(lienzo, dst)
        man[pid] = meta
    return dict(id=pid, antes=antes, despues=lienzo, meta=meta, nuevo=nuevo)


def comparacion(res, dst):
    """Antes (izquierda) y despues (derecha) de cada pieza, sobre gris, con la rejilla de casillas."""
    fil = [(r["antes"], r["despues"]) for r in res]
    W = max((a.width if a else 0) + d.width for a, d in fil) + 3 * 16
    Hh = sum(max(a.height if a else 0, d.height) + 16 for a, d in fil) + 16
    hoja = Image.new("RGBA", (W, Hh), (96, 92, 88, 255))
    y = 16
    for a, d in fil:
        x = 16
        for im in (a, d):
            if im is None:
                x += 16; continue
            for gx in range(0, im.width + 1, TILE):   # rejilla de casillas
                for gy in range(im.height):
                    hoja.putpixel((min(W - 1, x + gx), y + gy), (70, 66, 62, 255))
            hoja.alpha_composite(im, (x, y)); x += im.width + 16
        y += max(a.height if a else 0, d.height) + 16
    hoja.save(dst)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("aprobado")
    ap.add_argument("--juego", default=H("~/Panem"))
    ap.add_argument("--simular", action="store_true", help="no escribe nada; solo informa y compone la comparacion")
    a = ap.parse_args()
    ap_ = json.load(open(H(a.aprobado)))
    grupo = ap_["grupo"]
    gdir = os.path.join(H(a.juego), "public", "arte", grupo)
    mpath = os.path.join(gdir, "manifiesto.json")
    man = json.load(open(mpath))
    if not a.simular:   # copia de seguridad de todo lo que se va a sustituir
        bdir = H(f"~/PanemArte/respaldo/{datetime.datetime.now():%Y%m%d-%H%M%S}/{grupo}")
        os.makedirs(bdir, exist_ok=True)
        shutil.copy2(mpath, bdir)
        for pid in ap_["piezas"]:
            if os.path.exists(os.path.join(gdir, f"{pid}.png")):
                shutil.copy2(os.path.join(gdir, f"{pid}.png"), bdir)
        print("respaldo:", bdir)
    avisos, res = [], []
    for pid, cfg in ap_["piezas"].items():
        r = integrar(gdir, pid, cfg, man, a.simular, avisos); res.append(r)
        m = r["meta"]
        print(f"{'NUEVA ' if r['nuevo'] else ''}{pid}: {m['w']}x{m['h']} puerta={m.get('puerta')} "
              f"chimenea={m.get('chimenea')} luces={len(m.get('luces', []))}")
    if not a.simular:
        json.dump(man, open(mpath, "w"), ensure_ascii=False, indent=1, sort_keys=True)
    os.makedirs(H("~/PanemArte/integracion"), exist_ok=True)
    cmp_ = H(f"~/PanemArte/integracion/{grupo}_antes_despues.png")
    comparacion(res, cmp_)
    print("comparacion:", cmp_)
    for x in avisos:
        print("AVISO:", x)
    return 1 if avisos and "--estricto" in sys.argv else 0


if __name__ == "__main__":
    sys.exit(main())
