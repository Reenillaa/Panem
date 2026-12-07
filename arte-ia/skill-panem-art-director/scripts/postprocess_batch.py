#!/usr/bin/env python3
"""Organiza lo que ComfyUI termina del lote (procesado, no dibujo). Idempotente: se puede relanzar.

  $PY -I postprocess_batch.py [--watch]   (--watch: repite cada 5 min hasta que la cola quede vacia)
Salida: ~/PanemArte/lotes/<paquete>/<id>/  (raw, variantes paletizadas x escala, piezas de hojas)
        ~/PanemArte/lotes/_contactos/<paquete>.png  hojas de contactos para revisar
        ~/PanemArte/lotes/estado.json  resumen (hechos / fallidos / pendientes)
"""
import json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import panem_gen as pg

H = os.path.expanduser
ROOT = H("~/PanemArte/lotes"); LEDGER = f"{ROOT}/registro.jsonl"; DONE = f"{ROOT}/procesados.txt"
OUTDIR = H("~/ComfyUI-Shared/output")
SERVER = "http://127.0.0.1:8188"
HERE = os.path.dirname(os.path.abspath(__file__))
PY = sys.executable


def get(path):
    with urllib.request.urlopen(SERVER + path, timeout=60) as r:
        return json.loads(r.read())


def once():
    recs = [json.loads(l) for l in open(LEDGER)] if os.path.exists(LEDGER) else []
    done = set(open(DONE).read().split()) if os.path.exists(DONE) else set()
    est = {"hechos": 0, "fallidos": [], "pendientes": 0}
    touched = set()
    for r in recs:
        pid = r.get("prompt_id")
        if not pid:
            continue
        if pid in done:
            est["hechos"] += 1; continue
        h = get(f"/history/{pid}")
        if pid not in h:
            est["pendientes"] += 1; continue
        st = h[pid].get("status", {}).get("status_str")
        if st != "success":
            est["fallidos"].append(r["name"]); open(DONE, "a").write(pid + "\n"); continue
        dst = os.path.join(ROOT, r["pack"], r["id"]); os.makedirs(dst, exist_ok=True)
        arts = []
        for o in h[pid].get("outputs", {}).values():
            for im in o.get("images", []):
                src = os.path.join(OUTDIR, im["subfolder"], im["filename"])
                if not os.path.exists(src):
                    continue
                link = os.path.join(dst, f"s{r['seed']}_{im['filename']}")
                if not os.path.exists(link):
                    os.symlink(src, link)
                if "_art_" in im["filename"]:
                    arts.append(src)
        for i, a in enumerate(sorted(arts)):
            fin = os.path.join(dst, f"{r['id']}_s{r['seed']}_v{i}.png")
            if r.get("hoja"):
                tmp = fin.replace(".png", "_hoja.png")
                pg.postprocess(a, tmp, r["palette"], 1, 6, False)
                subprocess.run([PY, "-I", os.path.join(HERE, "split_sheet.py"), tmp,
                                os.path.join(dst, f"piezas_s{r['seed']}_v{i}"), r["id"], "--join", "0",
                                "--min", "40", "--scale", str(max(1, r["scale"] if r["scale"] > 1 else 2))],
                               capture_output=True)
            else:
                pg.postprocess(a, fin, r["palette"], r["scale"], 6, r.get("trim", False))
        open(DONE, "a").write(pid + "\n"); est["hechos"] += 1; touched.add(r["pack"])
    # hojas de contactos por paquete (solo los tocados en esta pasada)
    cdir = os.path.join(ROOT, "_contactos"); os.makedirs(cdir, exist_ok=True)
    for p in touched:
        for d in sorted(os.listdir(os.path.join(ROOT, p))):
            fins = sorted(f for f in os.listdir(os.path.join(ROOT, p, d)) if f.endswith(".png") and "_v" in f
                          and not f.endswith("_hoja.png") and not f.startswith("s"))
            hojas = sorted(f for f in os.listdir(os.path.join(ROOT, p, d)) if f.endswith("_hoja.png"))
            imgs = [os.path.join(ROOT, p, d, f) for f in (fins + hojas)][:12]
            if imgs:
                subprocess.run([PY, "-I", os.path.join(HERE, "contact_sheet.py"),
                                os.path.join(cdir, f"{p}__{d}.png"), *imgs, "--h", "240"], capture_output=True)
    q = get("/queue")
    est["cola"] = len(q["queue_running"]) + len(q["queue_pending"])
    est["t"] = time.strftime("%Y-%m-%d %H:%M:%S")
    json.dump(est, open(os.path.join(ROOT, "estado.json"), "w"), indent=2, ensure_ascii=False)
    return est


def reencolar():
    q = os.path.join(HERE, "queue_batch.py")
    print(time.strftime("%H:%M"), "cola vacia con pendientes: reencolando", flush=True)
    subprocess.run([PY, "-I", q, "--skip-done", "--only", "d12_edificios,d12_objetos,d12_terreno,d12_interiores,ui,"
                    "d9_edificios,d9_objetos,d9_terreno,d9_interiores", "--seeds", "4", "--seed0", "1200"])
    subprocess.run([PY, "-I", q, "--skip-done", "--front", "--only", "d12_npc,d9_npc", "--seeds", "3", "--seed0", "5000"])


if __name__ == "__main__":
    while True:
        try:
            e = once(); print(time.strftime("%H:%M"), "hechos", e["hechos"], "pend", e["pendientes"],
                              "fallidos", len(e["fallidos"]), "cola", e["cola"], flush=True)
        except Exception as ex:
            print("error:", ex, flush=True); e = {"cola": 1}
        if "--watch" in sys.argv and e.get("cola") == 0 and e.get("pendientes", 0) > 0:
            reencolar()  # ComfyUI se reinicio y perdio la cola: volver a encolar lo que falte
            continue
        if "--watch" not in sys.argv or e.get("cola", 1) == 0 and e.get("pendientes", 1) == 0:
            break
        time.sleep(300)
