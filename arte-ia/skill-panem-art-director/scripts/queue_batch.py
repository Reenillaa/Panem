#!/usr/bin/env python3
"""Encola en ComfyUI LOCAL un lote grande de paquetes de recursos y apunta cada trabajo en un registro.

  $PY -I queue_batch.py [--only d12,d9,...] [--seeds 2] [--dry]
Registro: ~/PanemArte/lotes/registro.jsonl (una linea por trabajo: nombre, paquete, prompt_id, opciones).
ComfyUI procesa la cola solo; postprocess_batch.py organiza y paletiza lo terminado.
"""
import argparse, json, os, sys, time, types, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import panem_gen as pg

H = os.path.expanduser
REF = H("~/PanemArte/ref/Panem-para-Claude")
CAM = f"{REF}/01-Primer-capitulo/CAMARA-04-mapa.png"
D12 = f"{REF}/01-Primer-capitulo/D12-collage.png"
D09 = f"{REF}/02-Ampliacion/D09-cereales.png"
ATLAS = f"{REF}/01-Primer-capitulo/ATLAS.png"
MENU = f"{REF}/01-Primer-capitulo/MENU.png"
PAL = {"d12": H("~/PanemArte/paletas/d12.png"), "d9": H("~/PanemArte/paletas/d9.png")}
LEDGER = H("~/PanemArte/lotes/registro.jsonl")

# Guias de geometria (camara aprobada CAMARA-04)
G_CASA = dict(ref=CAM, ref_crop="522,484,176,126", ref_cutout=True, pad=0.08, denoise=0.7)
G_AYTO = dict(ref=CAM, ref_crop="612,72,468,196", ref_cutout=True, pad=0.05, denoise=0.72)
G_MERC = dict(ref=CAM, ref_crop="108,622,248,228", ref_cutout=True, pad=0.06, denoise=0.72)
G_NAVE = dict(ref=CAM, ref_crop="1128,622,264,224", ref_cutout=True, pad=0.06, denoise=0.72)
ROJO = dict(ref_hue_map="205:12")   # tejado azul de la guia -> teja
ARTE_CASA, ARTE_AYTO, ARTE_MERC, ARTE_NAVE = "128x92", "192x80", "128x118", "144x122"

SHEET = ("pixel art, 16-bit handheld jrpg style, game asset sheet on plain white background, "
         "top-down three-quarter view, separate small objects spaced apart in rows, crisp pixels, dark outline, "
         "muted gritty colors, dystopian")
NPCS = ("pixel art, 16-bit handheld jrpg overworld sprite sheet on plain white background, many small chibi "
        "characters in rows, full body, big head, short body, small feet visible, front, side and back views, "
        "crisp pixels, dark outline, muted gritty colors, dystopian")
NEG_SHEET = "3d render, realistic, blurry, text, letters, ground, floor, background scene, overlapping"
NEG_NPC = "3d render, realistic, blurry, text, portrait, close-up, bust, cropped, background scene"
NEG_INT = "text, letters, dialog box, ui, menu, speech bubble, people"


def b(name, prompt, art=ARTE_CASA, g=G_CASA, extra=None, neg="trees, people", **kw):
    d = dict(kind="edificio", name=name, prompt=prompt, art=art, negative=neg, batch=3, **g)
    d.update(extra or {}); d.update(kw); return d


def sheet(name, what, npc=False, batch=2, **kw):
    return dict(kind="personaje" if npc else "objeto", name=name, raw_prompt=True, art="128x128", scale=1,
                prompt=(NPCS if npc else SHEET) + ", " + what, negative=NEG_NPC if npc else NEG_SHEET,
                batch=batch, hoja=True, **kw)


A1 = f"{REF}/01-Primer-capitulo/A1-elegir-columna-izquierda.png"
NPCA1 = ("pixel art, 16-bit handheld jrpg overworld character sprites, chibi proportions with big head, five full body "
         "characters standing on plain white background, front view, side view and back view, clean dark outline, "
         "cute readable faces with big dark eyes, same style as the reference, muted gritty colors")
NEG_A1 = "3d render, realistic, blurry, text, letters, background scene, tiny figures, crowd, cropped"


def npc(name, what, denoise=0.62, batch=2, **kw):
    """NPC guiados por la lamina A1 aprobada (columna izquierda): misma proporcion, cara y contorno."""
    return dict(kind="personaje", name=name, raw_prompt=True, art="96x136", scale=1, ref=A1,
                ref_crop="20,220,470,660", ref_cutout=True, pad=0.04, denoise=denoise,
                prompt=NPCA1 + ", " + what, negative=NEG_A1, batch=batch, hoja=True, **kw)


def interior(name, ref, crop, what, **kw):
    return dict(kind="interior", name=name, ref=ref, ref_crop=crop, denoise=0.58, art="128x120",
                prompt=what + ", worn and poor, dim warm lamp light, soot and dust", negative=NEG_INT, batch=2, **kw)


def terreno(name, what, ref=None, crop=None, **kw):
    d = dict(kind="terreno", name=name, art="128x96", prompt=what, batch=2,
             negative="people, character, buildings, house, text")
    if ref: d.update(ref=ref, ref_crop=crop, denoise=0.62)
    d.update(kw); return d


D12_MAT = "Seam coal mining district, soot-stained, poor, dark grey slate roof with patches, weathered grey wooden planks, coal dust"
PAQ = {
 # ---------------- DISTRITO 12 ----------------
 "d12_edificios": [
  b("casa_minera_a", f"tiny miner shack, {D12_MAT}, one small dim yellow lit window, crooked door, tin chimney pipe", neg="blue roof, trees, people"),
  b("casa_minera_b", f"poor miner family house, {D12_MAT}, boarded window, rain barrel, sagging roof", neg="blue roof, trees, people"),
  b("casa_minera_c", "poor miner house of grey stone and tar paper roof, soot stains, small lit window, laundry line under the eave, coal dust", neg="blue roof, trees, people"),
  b("casa_comerciante", "merchant quarter town house, faded red clay tile roof, ochre plaster facade with cracks, green shutters, flower box, lit windows", extra=ROJO),
  b("casa_verde", "modest olive green plaster house with faded red tile roof, wooden porch, lit windows, small garden fence", extra=ROJO),
  b("panaderia", "bakery shop, faded red and cream striped awning over the front, red tile roof, warm lit shop window with bread loaves, wooden sign with bread icon", art=ARTE_MERC, g=G_MERC, extra=ROJO, neg="blue awning, blue roof, people, text"),
  b("mercado_negro", "black market stall building in an old warehouse, torn dark red cloth awning, crates, hanging lanterns, shady, soot", art=ARTE_MERC, g=G_MERC, neg="blue awning, people, text"),
  b("clinica", "small poor clinic, grey stone walls, slate roof, white cloth curtains in lit window, red cross sign above the door", neg="blue roof, people, text"),
  b("ayuntamiento", "Justice Building town hall of a mining district, grey stone, columns, wide steps, dark slate roof, green banners, Capitol emblem, grim and imposing", art=ARTE_AYTO, g=G_AYTO, neg="trees, people, text"),
  b("estacion_carbon", "coal loading station, big open wooden shed with heavy beams, piles of black coal, coal mine carts on rails inside, hanging lanterns, soot", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("vestidores", "miners changing house, long grey wooden building with corrugated metal roof, rusty, small lit windows, double door", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("taberna", "old tavern Hob-style, dark timber and stone, slate roof, warm lit windows, hanging wooden sign with a mug, barrels by the door", neg="blue roof, people, text"),
  b("banos", "public bathhouse for miners, grey stone building, steam from chimney, slate roof, small lit windows", neg="blue roof, people, text"),
  b("estacion_tren", "small grim train station with platform roof on iron posts, slate roof, clock, benches, Capitol posters", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("bocamina", "coal mine entrance tunnel in a rocky hillside, wooden support beams, rails going inside, lanterns, coal piles, mining elevator tower", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
 ],
 "d12_objetos": [
  sheet("mineria", "coal mine carts full of coal, piles of black coal, pickaxes, shovels, miner lanterns, wooden support beams, rail track pieces, coal sacks"),
  sheet("calle", "iron street lamp posts with warm light, wooden benches, old barrels, wooden crates, rain barrels, laundry line with clothes, torn propaganda posters on boards, trash"),
  sheet("vallas", "wooden fence segments, broken wooden fence, chain link fence with barbed wire, electrified fence posts with warning sign, wooden gate"),
  sheet("naturaleza", "dark green leafy trees, autumn trees, bushes, tree stumps, wild flowers, grey rocks, tall grass tufts, dandelions"),
  sheet("animales", "sheep, goat, grey cat, chickens, crow, stray dog", ),
  sheet("iconos_tienda", "inventory item icons: bread loaf, coal lump, medicine bottle, herbs, apple, cheese, knife, rope, bow and arrows, coins, bandage, water flask", raw_extra=True),
 ],
 "d12_npc": [
  npc("mineros", "adult coal miners, dirty sooty faces, miner helmets with headlamp, grey and dark blue patched work jackets, brown trousers, boots"),
  npc("mineras", "adult women of a poor mining town, worn grey dresses, shawls, aprons, dark braids, tired faces"),
  npc("ninos", "poor thin children of a mining town, patched oversized clothes, scarves, messy hair"),
  npc("ancianos", "elderly villagers of a mining town, grey hair, walking stick, patched coats, hunched"),
  npc("comerciantes", "baker woman with white cap and apron, nurse with red cross cap, hooded black market dealer, tavern keeper with beard, mayor in grey suit"),
  npc("agentes_paz", "peacekeepers in white armored uniforms and white helmets with dark visors, rifles, batons"),
  npc("capitolio", "flamboyant Capitol citizens with colorful wigs, extravagant bright pink and teal clothes, makeup"),
  npc("protagonista", "the same boy in every view: messy dark brown hair, teal green jacket with yellow patches, cream scarf, dark brown trousers, brown boots", denoise=0.45),
  npc("protagonista_chica", "the same girl in every view: dark brown hair in a long braid, grey green hunting jacket, cream scarf, brown trousers, boots", denoise=0.55),
  npc("editor_variedad", "five different young villagers for a character creator, different hairstyles, hair colors and skin tones, simple worn work clothes"),
 ],
 "d12_terreno": [
  terreno("adoquin", "top-down cobblestone street, worn grey stones, coal dust in the gaps, puddles", ref=D12, crop="300,200,250,110"),
  terreno("tierra_carbon", "top-down dark dirt road with black coal dust, footprints, cart ruts, small coal lumps"),
  terreno("pradera", "top-down meadow, green grass with wild flowers, tufts, clover", ref=D12, crop="1126,200,265,112"),
  terreno("bosque", "top-down forest floor, fallen leaves, moss, roots, ferns, small stones"),
  terreno("via_tren", "top-down railway track on gravel ballast, wooden sleepers, rusty rails, weeds", art="128x64"),
  terreno("escorial", "top-down slag heap ground, black gravel, coal waste, dead grass, rusty scraps"),
 ],
 "d12_interiores": [
  interior("int_panaderia", D12, "10,392,274,190", "bakery interior seen from above at three-quarter angle, counter with bread, shelves, brick oven"),
  interior("int_mercado_negro", D12, "294,380,262,204", "black market interior, hanging goods, crates, lanterns, dark red cloth"),
  interior("int_clinica", D12, "568,380,266,200", "poor clinic interior, cot bed, medicine shelves, white curtains"),
  interior("int_estacion", D12, "844,380,268,200", "coal station interior, coal carts, coal piles, beams"),
  interior("int_vestidores", D12, "1122,380,272,200", "miners locker room, grey metal lockers, wooden benches, coats on hooks"),
  interior("int_casa", D12, "10,596,274,224", "poor family home interior, wooden floor, bed with checkered blanket, iron stove, table, rug"),
  interior("int_casa_pobre", D12, "294,596,262,224", "very poor shack interior, stone floor, bunk beds, small stove, table"),
  interior("int_ayuntamiento", D12, "568,596,266,224", "town hall office interior, desk, banner, bookshelf, chairs"),
  interior("int_taberna", D12, "844,596,268,224", "tavern interior, round tables, stools, barrels, notice board, lanterns"),
  interior("int_banos", D12, "1122,596,272,224", "bathhouse interior, stone pool with steaming water, buckets, benches"),
  sheet("muebles", "interior furniture: beds with checkered blankets, bunk beds, iron stoves, wooden tables, chairs, shelves with jars, counters, metal lockers, rugs, lamps, bookshelves"),
 ],
 # ---------------- UI / MAPA ----------------
 "ui": [
  dict(kind="objeto", name="ui_kit", raw_prompt=True, art="128x128", scale=2, batch=2, hoja=True,
       prompt="pixel art rpg user interface kit on plain white background: dark wooden panels with riveted gold metal frames, cream parchment dialogue boxes, buttons, health bars, small icons, crisp pixels, separate elements",
       negative="text, letters, words, 3d, blurry"),
  dict(kind="objeto", name="retratos", raw_prompt=True, art="128x128", scale=2, batch=2, hoja=True,
       prompt="pixel art dialogue portraits sheet on plain white background, busts of poor mining town villagers, miners, baker, nurse, peacekeeper, old man, crisp pixels, muted colors, dystopian",
       negative="text, letters, 3d, blurry"),
  dict(kind="terreno", name="titulo", ref=MENU, denoise=0.55, art="240x135", scale=4, batch=2,
       prompt="pixel art title screen illustration, train platform of a coal mining district at sunset, grim and cinematic, steam locomotive, lanterns",
       negative="text, letters, logo, ui, menu"),
  dict(kind="terreno", name="mapa_mundo", ref=ATLAS, denoise=0.55, art="192x128", scale=5, batch=2,
       prompt="pixel art regional map of a dystopian country seen from above like a handheld jrpg region map, twelve districts as small towns, mountains, forests, rivers, railway lines connecting them, a shining capital city in the mountains",
       negative="text, letters, labels, 3d"),
 ],
 # ---------------- DISTRITO 9 (produccion aprobada) ----------------
 "d9_edificios": [
  b("casa_obrera", "poor grain worker house, whole roof made of faded terracotta red clay tiles seen from above, uneven old tiles, a few broken tiles, low front facade of cracked grimy cream plaster with exposed stone base, two small warm yellow lit windows, worn wooden door, soot stains", extra=ROJO, neg="blue roof, slate roof, trees, people"),
  b("silos", "group of tall corrugated steel grain silos with rust streaks, pipes and conveyor between them, ladders, wheat emblem banner", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("granero", "big faded red wooden barn with large open doors, threshing machine inside, hay, rusty metal roof", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("fabrica", "grain processing factory, brick and corrugated metal, tall smoking chimney, conveyor belts, rusty pipes, grim industrial", art=ARTE_NAVE, g=G_NAVE, neg="boat, ship, water, people"),
  b("cooperativa", "grain cooperative office of grey stone, dark slate roof, green banners with wheat emblem, arched door", neg="people, text"),
  b("salon_civico", "civic hall of a grain district, cream stone columns, steps, green banners with wheat emblem, Capitol emblem, imposing", art=ARTE_AYTO, g=G_AYTO, extra=ROJO, neg="people, text"),
  b("molino", "old stone windmill with wooden sails, sacks of flour at the door", neg="people, text"),
  b("mercado_semillas", "seed market stalls with faded green and white striped awnings, crates of grain and seeds, lanterns", art=ARTE_MERC, g=G_MERC, neg="blue awning, people, text"),
 ],
 "d9_objetos": [
  sheet("sacos_cajas", "burlap grain sacks, piles of sacks, wooden crates, stacked crates"),
  sheet("agricola", "wheelbarrow, hay bales, wheat sheaves, scythe, pitchfork, old tractor, rusty plow, grain cart"),
  sheet("calle9", "street lamps, benches, water pump, wells, scarecrows, broken wooden fences, propaganda posters"),
  sheet("plantas9", "wheat plants, sunflowers, bushes, fruit trees, dry grass tufts, corn stalks"),
 ],
 "d9_npc": [
  npc("trabajadores9", "grain field workers with straw hats, faded overalls, dusty clothes, sickles"),
  npc("agentes9", "peacekeepers in white armored uniforms and white helmets with dark visors, rifles"),
 ],
 "d9_terreno": [
  terreno("trigal", "top-down golden wheat field, dense wheat ears seen from above in rows, a few weeds"),
  terreno("camino9", "top-down dusty dirt road with cart ruts and wheat stalks at the edges", ref=D09, crop="8,200,268,134"),
  terreno("empedrado9", "top-down worn cobblestone path, cream stones, dry grass in gaps"),
 ],
 "d9_interiores": [
  interior("int_semillas", D09, "10,400,262,200", "seed shop interior, shelves with seed packets, counter"),
  interior("int_molino", D09, "292,400,262,200", "mill interior, millstone, flour sacks, hopper"),
  interior("int_pan9", D09, "568,400,266,200", "bread and cereal shop interior, shelves of bread, counter"),
  interior("int_casa9", D09, "292,626,262,232", "worker home interior, wooden floor, bed, stove, table"),
  interior("int_salon9", D09, "848,626,264,232", "civic hall interior, benches, desk, green banner"),
 ],
}
for p in PAQ:  # paleta por paquete
    for j in PAQ[p]:
        j["pack"] = p
        if p.startswith("d12"): j.setdefault("palette", PAL["d12"])
        elif p.startswith("d9"): j.setdefault("palette", PAL["d9"])

DEF = dict(scale=2, colors=32, palette="", down="area", ref="", ref_crop="", denoise=0.6, ref_cutout=False,
           ref_gray=False, ref_hue_map="", pad=0.0, steps=8, cfg=1.6, lora=1.0, negative="", keep_bg=False,
           raw_prompt=False, trim=False, min_island=6, control=None, control_strength=0.7,
           control_end=0.8, acelerador="lcm")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=""); ap.add_argument("--seeds", type=int, default=2)
    ap.add_argument("--seed0", type=int, default=1200); ap.add_argument("--dry", action="store_true"); ap.add_argument("--front", action="store_true")
    ap.add_argument("--skip-done", action="store_true", help="reanuda: no encola lo ya terminado y retira del registro lo perdido")
    ap.add_argument("--server", default="http://127.0.0.1:8188")
    a = ap.parse_args()
    packs = [p for p in PAQ if not a.only or any(p.startswith(o) for o in a.only.split(","))]
    os.makedirs(os.path.dirname(LEDGER), exist_ok=True)
    done_names = set()
    if a.skip_done and os.path.exists(LEDGER):
        dpath = os.path.join(os.path.dirname(LEDGER), "procesados.txt")
        dpids = set(open(dpath).read().split()) if os.path.exists(dpath) else set()
        recs = [json.loads(l) for l in open(LEDGER)]
        keep = [r for r in recs if r.get("prompt_id") in dpids or r["pack"] not in packs]
        done_names = {r["name"] for r in keep}
        open(LEDGER, "w").write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in keep))
    n = 0
    for s in range(a.seeds):          # primero una pasada de todo, luego mas semillas
        for p in packs:
            for j in PAQ[p]:
                o = dict(DEF); o.update({k: v for k, v in j.items() if k not in ("hoja", "raw_extra")})
                o["name"] = f"{p}__{j['name']}__s{s}"
                if o["name"] in done_names:
                    n += 1; continue
                o["seed"] = a.seed0 + s * 7919 + n
                o["art"] = tuple(int(v) for v in o["art"].split("x"))
                o.pop("pack", None)
                ns = types.SimpleNamespace(**o)
                wf, pos, gsize = pg.build(ns)
                rec = dict(pack=p, id=j["name"], hoja=j.get("hoja", False), seed=o["seed"], name=o["name"],
                           art=list(o["art"]), scale=o["scale"], palette=o["palette"], kind=o["kind"],
                           trim=o["trim"] or j.get("hoja", False), prompt=pos)
                if not a.dry:
                    r = json.loads(pg.http(a.server, "/prompt", {"prompt": wf, "client_id": "panem-lote", **({"front": True} if a.front else {})}))
                    rec["prompt_id"] = r["prompt_id"]; rec["t"] = time.time()
                    open(LEDGER, "a").write(json.dumps(rec, ensure_ascii=False) + "\n")
                n += 1
    print(f"{n} trabajos {'(simulado)' if a.dry else 'encolados'} -> {LEDGER}")


if __name__ == "__main__":
    main()
