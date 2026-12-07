#!/usr/bin/env python3
"""Panem Art Director - generador de piezas con ComfyUI LOCAL.

texto (+ recorte de una lamina aprobada como guia img2img) -> SDXL + pixel-art-xl + LCM
-> BiRefNet (fondo fuera) -> rejilla de arte (ancho x alto en px de ARTE) -> paleta
-> paleta comun del distrito (opcional) -> x2 nearest = px de MUNDO del motor de Panem.

Ejecutar con el Python de ComfyUI (trae PIL/numpy):
  PY=~/ComfyUI-Installs/ComfyUI/ComfyUI/.venv/bin/python3
  $PY -I panem_gen.py --kind edificio --name d9_casa_obrera --art 100x104 \
      --prompt "..." --ref ~/PanemArte/ref/Panem-para-Claude/02-Ampliacion/D09-cereales.png \
      --ref-crop 8,622,268,240 --denoise 0.62 --palette ~/PanemArte/paletas/d9.png

Nunca llama a APIs de pago ni a la nube. Solo usa nodos nativos de ComfyUI.
"""
import argparse, copy, json, os, random, re, shutil, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
WORKFLOW = os.path.join(HERE, "..", "workflows", "pixel_sprite_api.json")
COMFY_INPUT = os.path.expanduser("~/ComfyUI-Shared/input")
BG_NODES = ["10", "11", "14", "15", "16", "17", "18", "19"]

# Estilo comun (ver ART_DIRECTION.md del repo). Perspectiva de RPG de DS: cenital 3/4.
STYLE = ("pixel art, 16-bit handheld jrpg style, top-down three-quarter view, "
         "camera above looking down at 45 degrees, crisp pixels, clean dark outline, detailed texture, "
         "muted gritty colors, soft warm light from upper left")
KIND = {
    "edificio": "single building seen from above at three-quarter angle, roof and front facade visible, door at the bottom, isolated, plain white background",
    "personaje": "single chibi character, big head, short body, full body, standing, facing the camera, isolated, plain white background",
    "objeto": "single game prop, three-quarter top-down view, isolated, plain white background",
    "terreno": "top-down ground texture, seen from above, no buildings, no characters, fills the whole frame",
    "interior": "room interior seen from above at three-quarter angle, back wall visible, wooden floor",
}
NEG = ("3d render, realistic, photo, blurry, smooth gradient, isometric, side view, text, letters, watermark, "
       "signature, frame, border, ui, multiple objects, cropped, cut off, cute pastel")


def http(server, path, data=None):
    req = urllib.request.Request(server + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def gen_size(aw, ah):
    # lienzo SDXL ~1 Mpx con el aspecto de la pieza, multiplo de 64
    import math
    k = math.sqrt(1024 * 1024 / (aw * ah))
    return max(512, int(aw * k) // 64 * 64), max(512, int(ah * k) // 64 * 64)


def prep_ref(args, gw, gh):
    from PIL import Image
    im = Image.open(os.path.expanduser(args.ref)).convert("RGB")
    if args.ref_crop:
        x, y, w, h = [int(v) for v in args.ref_crop.split(",")]
        im = im.crop((x, y, x + w, y + h))
    if args.pad > 0:
        mw, mh = int(im.width * args.pad), int(im.height * args.pad)
        big = Image.new("RGB", (im.width + 2 * mw, im.height + 2 * mh), (244, 244, 240))
        big.paste(im, (mw, mh)); im = big
    if args.ref_hue_map:  # p.ej. 205:12 -> tonos azules (+-35 grados) pasan a terracota
        import numpy as np
        src_h, dst_h = [int(v) / 360 * 255 for v in args.ref_hue_map.split(":")]
        hsv = np.array(im.convert("HSV")).astype(int)
        d = np.abs(((hsv[..., 0] - src_h + 128) % 255) - 128)
        sel = (d < 25) & (hsv[..., 1] > 25)
        hsv[..., 0][sel] = int(dst_h)
        hsv[..., 1][sel] = np.minimum(255, hsv[..., 1][sel] * 1.6 + 40)
        im = Image.fromarray(hsv.astype("uint8"), "HSV").convert("RGB")
    if args.ref_gray:  # conserva geometria/luz de la lamina, deja el color al prompt
        im = im.convert("L").convert("RGB")
    im = im.resize((gw, gh), Image.LANCZOS)
    os.makedirs(COMFY_INPUT, exist_ok=True)
    name = f"panem_ref_{args.name}.png"
    im.save(os.path.join(COMFY_INPUT, name))
    return name


def build(args):
    wf = copy.deepcopy(json.load(open(WORKFLOW)))
    aw, ah = args.art
    gw, gh = gen_size(aw, ah)
    kind_txt = KIND[args.kind]
    pos = args.prompt if args.raw_prompt else f"{STYLE}, {args.prompt}, {kind_txt}"
    wf["5"]["inputs"]["text"] = pos
    wf["6"]["inputs"]["text"] = NEG + (", " + args.negative if args.negative else "")
    wf["7"]["inputs"].update(width=gw, height=gh, batch_size=args.batch)
    wf["8"]["inputs"].update(seed=args.seed, steps=args.steps, cfg=args.cfg)
    wf["3"]["inputs"].update(strength_model=args.lora, strength_clip=args.lora)
    if getattr(args, "lora_nombre", None):
        wf["3"]["inputs"]["lora_name"] = args.lora_nombre
    if getattr(args, "acelerador", "lcm") == "dmd2":   # DMD2: 4 pasos, cfg 1, sampler lcm
        wf["4"]["inputs"]["lora_name"] = "dmd2_sdxl_4step_lora_fp16.safetensors"
    for n in ("12", "15"):
        wf[n]["inputs"].update(width=aw, height=ah)
    wf["12"]["inputs"]["upscale_method"] = args.down
    wf["13"]["inputs"].update(colors=args.colors, dither="none")
    sc = max(1, 512 // max(aw, ah))
    wf["21"]["inputs"].update(width=aw * sc, height=ah * sc)
    prefix = f"{getattr(args, 'carpeta', None) or 'panem'}/{args.name}"
    wf["20"]["inputs"]["filename_prefix"] = prefix + "_art"
    wf["22"]["inputs"]["filename_prefix"] = prefix + "_preview"
    wf["23"]["inputs"]["filename_prefix"] = prefix + "_raw"
    if args.ref:  # img2img guiado por la lamina aprobada
        wf["30"] = {"class_type": "LoadImage", "inputs": {"image": prep_ref(args, gw, gh)}}
        guide = ["30", 0]
        if args.ref_cutout:  # aisla el sujeto de la lamina (BiRefNet) y lo pone sobre blanco
            wf.setdefault("10", {"class_type": "LoadBackgroundRemovalModel", "inputs": {"bg_removal_name": "birefnet.safetensors"}})
            wf["40"] = {"class_type": "RemoveBackground", "inputs": {"bg_removal_model": ["10", 0], "image": ["30", 0]}}
            wf["41"] = {"class_type": "EmptyImage", "inputs": {"width": gw, "height": gh, "batch_size": 1, "color": 0xF4F4F0}}
            wf["42"] = {"class_type": "ImageCompositeMasked", "inputs": {"destination": ["41", 0], "source": ["30", 0],
                        "x": 0, "y": 0, "resize_source": False, "mask": ["40", 0]}}
            wf["43"] = {"class_type": "SaveImage", "inputs": {"images": ["42", 0], "filename_prefix": prefix + "_guia"}}
            guide = ["42", 0]
        if args.control:  # ControlNet Union: la forma/postura de la guia manda aunque el denoise sea alto
            tipo = {"canny": "canny/lineart/anime_lineart/mlsd", "depth": "depth", "pose": "openpose",
                    "tile": "tile"}[args.control]
            wf["50"] = {"class_type": "ControlNetLoader", "inputs": {"control_net_name": "controlnet-union-sdxl-promax.safetensors"}}
            wf["51"] = {"class_type": "SetUnionControlNetType", "inputs": {"control_net": ["50", 0], "type": tipo}}
            cimg = guide
            if args.control == "canny":
                wf["52"] = {"class_type": "Canny", "inputs": {"image": guide, "low_threshold": 0.15, "high_threshold": 0.45}}
                wf["54"] = {"class_type": "SaveImage", "inputs": {"images": ["52", 0], "filename_prefix": prefix + "_control"}}
                cimg = ["52", 0]
            wf["53"] = {"class_type": "ControlNetApplyAdvanced", "inputs": {
                "positive": ["5", 0], "negative": ["6", 0], "control_net": ["51", 0], "image": cimg,
                "strength": args.control_strength, "start_percent": 0.0, "end_percent": args.control_end, "vae": ["2", 0]}}
            wf["8"]["inputs"]["positive"] = ["53", 0]; wf["8"]["inputs"]["negative"] = ["53", 1]
        if args.denoise < 1.0:   # img2img desde la guia; con denoise 1 solo guia ControlNet (txt2img)
            wf["31"] = {"class_type": "VAEEncode", "inputs": {"pixels": guide, "vae": ["2", 0]}}
            if args.batch > 1:
                wf["32"] = {"class_type": "RepeatLatentBatch", "inputs": {"samples": ["31", 0], "amount": args.batch}}
                wf["8"]["inputs"]["latent_image"] = ["32", 0]
            else:
                wf["8"]["inputs"]["latent_image"] = ["31", 0]
            wf["8"]["inputs"]["denoise"] = args.denoise
            wf.pop("7")
    if getattr(args, "estilo", None):   # IP-Adapter: copia el estilo de una pieza aprobada (coherencia)
        from PIL import Image
        os.makedirs(COMFY_INPUT, exist_ok=True)
        nombre = f"panem_estilo_{os.path.basename(args.estilo)}"
        Image.open(os.path.expanduser(args.estilo)).convert("RGB").save(os.path.join(COMFY_INPUT, nombre))
        wf["60"] = {"class_type": "IPAdapterUnifiedLoader", "inputs": {"model": wf["8"]["inputs"]["model"], "preset": "PLUS (high strength)"}}
        wf["61"] = {"class_type": "LoadImage", "inputs": {"image": nombre}}
        wf["62"] = {"class_type": "IPAdapterAdvanced", "inputs": {"model": ["60", 0], "ipadapter": ["60", 1], "image": ["61", 0],
                    "weight": args.estilo_peso, "weight_type": "style transfer", "combine_embeds": "concat",
                    "start_at": 0.0, "end_at": 1.0, "embeds_scaling": "V only"}}
        wf["8"]["inputs"]["model"] = ["62", 0]
    if args.keep_bg or args.kind in ("terreno", "interior"):
        for n in BG_NODES:
            wf.pop(n)
        wf["20"]["inputs"]["images"] = ["13", 0]
        wf["21"]["inputs"]["image"] = ["13", 0]
    return wf, pos, (gw, gh)


def postprocess(src, dst, palette, scale, min_island, trim=False):
    """Procesado (no dibujo): paleta comun, limpieza de pixeles sueltos de alfa y escala de mundo."""
    from PIL import Image
    import numpy as np
    im = Image.open(src).convert("RGBA")
    a = np.array(im.getchannel("A"))
    if palette:
        pal = Image.open(os.path.expanduser(palette)).convert("RGB")
        pimg = Image.new("P", (1, 1)); flat = [c for px in pal.get_flattened_data() for c in px]
        pimg.putpalette(flat + flat[:3] * (256 - len(flat) // 3))
        rgb = im.convert("RGB").quantize(palette=pimg, dither=Image.Dither.NONE).convert("RGB")
        im = rgb.convert("RGBA")
    if min_island > 0 and a.min() == 0:
        from scipy.ndimage import label
        lab, n = label(a > 0)
        for i in range(1, n + 1):
            if (lab == i).sum() < min_island:
                a[lab == i] = 0
    im.putalpha(Image.fromarray(a))
    if trim and im.getbbox():
        im = im.crop(im.getchannel("A").getbbox())
    if scale > 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    im.save(dst, optimize=True)
    return im.size


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--prompt", required=True, help="sujeto concreto, en ingles")
    p.add_argument("--name", required=True)
    p.add_argument("--kind", choices=list(KIND), default="objeto")
    p.add_argument("--art", required=True, help="tamano en px de ARTE, p.ej. 100x104 (mundo = x2)")
    p.add_argument("--scale", type=int, default=2, help="px de mundo por px de arte (motor Panem: 2)")
    p.add_argument("--colors", type=int, default=32)
    p.add_argument("--palette", default="", help="PNG con la paleta comun del distrito")
    p.add_argument("--down", default="area", choices=["area", "nearest-exact", "bilinear", "lanczos"])
    p.add_argument("--ref", default="", help="lamina aprobada para guiar composicion/perspectiva (img2img)")
    p.add_argument("--ref-crop", default="", help="x,y,w,h del recorte de la lamina")
    p.add_argument("--denoise", type=float, default=0.6, help="img2img: 0.45 fiel a la lamina .. 0.8 libre")
    p.add_argument("--ref-hue-map", default="", help="recolorea la guia: tono_origen:tono_destino en grados (205:12 azul->teja)")
    p.add_argument("--ref-gray", action="store_true", help="guia en grises: solo geometria, el color lo pone el prompt")
    p.add_argument("--ref-cutout", action="store_true", help="aislar el sujeto de la lamina antes del img2img")
    p.add_argument("--pad", type=float, default=0.0, help="margen blanco alrededor del recorte (fraccion), evita que el sujeto llene el lienzo")
    p.add_argument("--seed", type=int, default=-1)
    p.add_argument("--batch", type=int, default=1)
    p.add_argument("--steps", type=int, default=8)
    p.add_argument("--cfg", type=float, default=1.6)
    p.add_argument("--lora", type=float, default=1.0)
    p.add_argument("--negative", default="")
    p.add_argument("--keep-bg", action="store_true")
    p.add_argument("--estilo", help="imagen de referencia de estilo (IP-Adapter, transferencia de estilo)")
    p.add_argument("--estilo-peso", type=float, default=0.8)
    p.add_argument("--lora-nombre", help="LoRA de estilo en lugar de pixel-art-xl (p. ej. PixelArtRedmond-Lite64.safetensors)")
    p.add_argument("--carpeta", help="subcarpeta de salida en ComfyUI/output (p. ej. panem_pokemon)")
    p.add_argument("--trim", action="store_true", help="recorta el margen transparente (objetos y personajes)")
    p.add_argument("--raw-prompt", action="store_true")
    p.add_argument("--min-island", type=int, default=6, help="borra islas de alfa menores (px de arte)")
    p.add_argument("--out", default=os.path.expanduser("~/PanemArte/generated"))
    p.add_argument("--server", default="http://127.0.0.1:8188")
    p.add_argument("--free-after", action="store_true")
    p.add_argument("--control", choices=["canny", "depth", "pose", "tile"], help="ControlNet Union con la guia --ref")
    p.add_argument("--control-strength", type=float, default=0.7)
    p.add_argument("--control-end", type=float, default=0.8)
    p.add_argument("--acelerador", choices=["lcm", "dmd2"], default="lcm", help="LoRA de pocos pasos (dmd2: --steps 4 --cfg 1)")
    p.add_argument("--front", action="store_true", help="pone el trabajo al principio de la cola de ComfyUI")
    args = p.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_\-]+", args.name):
        sys.exit("--name solo admite letras, numeros, _ y -")
    args.art = tuple(int(v) for v in args.art.lower().split("x"))
    if args.seed < 0:
        args.seed = random.randint(0, 2**32 - 1)
    try:
        http(args.server, "/system_stats")
    except Exception as e:
        sys.exit(f"ComfyUI no responde en {args.server} ({e}). Abre Comfy Desktop y reintenta.")

    wf, pos, gsize = build(args)
    t0 = time.time()
    pid = json.loads(http(args.server, "/prompt", {"prompt": wf, "client_id": "panem-art-director", **({"front": True} if getattr(args, "front", False) else {})}))["prompt_id"]
    print(f"prompt_id={pid} seed={args.seed} lienzo={gsize}", flush=True)
    while True:
        hist = json.loads(http(args.server, f"/history/{pid}"))
        if pid in hist:
            entry = hist[pid]; break
        time.sleep(2)
    if entry.get("status", {}).get("status_str") != "success":
        print(json.dumps(entry.get("status"), indent=2)[:4000]); sys.exit("La generacion fallo.")

    out = os.path.join(args.out, args.name)
    os.makedirs(out, exist_ok=True)
    files = {}
    for out_node in entry.get("outputs", {}).values():
        for img in out_node.get("images", []):
            q = urllib.parse.urlencode({k: img[k] for k in ("filename", "subfolder", "type")})
            dst = os.path.join(out, img["filename"])
            open(dst, "wb").write(urllib.request.urlopen(f"{args.server}/view?{q}", timeout=60).read())
            files.setdefault(img["filename"].rsplit("_", 2)[0].rsplit("_", 1)[-1], []).append(dst)
    finals = []
    for i, art in enumerate(sorted(files.get("art", []))):
        dst = os.path.join(out, f"{args.name}_v{i}_mundo.png")
        size = postprocess(art, dst, args.palette, args.scale, args.min_island, args.trim)
        finals.append(dst)
    meta = {k: (v if not isinstance(v, tuple) else list(v)) for k, v in vars(args).items()}
    meta.update(prompt_final=pos, prompt_id=pid, lienzo=list(gsize), finales=finals,
                modelos=["sd_xl_base_1.0", "pixel-art-xl", "lcm-lora-sdxl", "sdxl-vae-fp16-fix", "birefnet"])
    json.dump(meta, open(os.path.join(out, f"{args.name}_{pid[:8]}.json"), "w"), indent=2, ensure_ascii=False)
    if args.free_after:
        http(args.server, "/free", {"unload_models": True, "free_memory": True})
    print(f"OK en {time.time() - t0:.1f}s")
    for f in sorted(sum(files.values(), [])) + finals:
        print("  " + f)


if __name__ == "__main__":
    main()
