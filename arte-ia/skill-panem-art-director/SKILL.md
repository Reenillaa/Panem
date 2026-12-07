---
name: panem-art-director
description: Director de arte de Panem. Úsala SIEMPRE que haya que crear, regenerar, revisar o integrar arte del juego Panem (edificios, personajes, spritesheets, tilesets, terreno, objetos, interiores, animaciones, UI) o comprobar ComfyUI/MCP. Genera con IA en ComfyUI local (Mac M5, MPS) en perspectiva cenital ¾ de RPG de DS; nunca dibuja arte con código ni usa la nube.
---

# Panem Art Director

Lee primero `~/Panem/ART_DIRECTION.md` (reglas vinculantes) y `~/Panem/ROADMAP.md` (qué toca ahora).

## Reglas

1. **Solo arte generado por IA en ComfyUI local** (`127.0.0.1:8188`). Prohibido dibujar arte con código,
   Canvas, SVG, matrices de píxeles o formas. El código solo procesa (recorte, fondo, paleta, escala, atlas,
   composición de previsualizaciones).
2. **Sin nube ni pago**: nada de nodos *partner* (Bria, Recraft, etc.), `comfy generate`, Comfy Cloud ni
   `--where cloud`. Nada de CUDA ni modelos que no quepan en 16 GB.
3. **Perspectiva cenital ¾ de Pokémon DS** (HGSS/Blanco y Negro): tejado visto desde arriba + fachada baja.
   No isométrico. Escala: casilla 40 px de mundo, 1 px de arte = 2 px de mundo.
4. **Mira cada PNG** (Read; usa `contact_sheet.py` para comparar variantes) y aplica el control de calidad
   de ART_DIRECTION §9. Rechaza y regenera sin miedo; di qué falló.
5. Poco y validado: muestra pequeña → aprobación del propietario → producción.

## Instalación

| Pieza | Ruta |
|---|---|
| ComfyUI Desktop 0.47 | `~/ComfyUI-Installs/ComfyUI/ComfyUI`; Python: `.venv/bin/python3` (torch MPS) |
| Modelos | `~/ComfyUI-Shared/models`: `checkpoints/sd_xl_base_1.0`, `loras/pixel-art-xl`, `loras/lcm-lora-sdxl`, `vae/sdxl-vae-fp16-fix`, `background_removal/birefnet` |
| MCP | `comfy-mcp` (venv `~/.local/share/comfy-mcp/venv`, `COMFY_BIN=…/bin/comfy`, `--where local` por defecto) |
| Láminas | `~/PanemArte/ref/Panem-para-Claude/` (CAMARA-04 = cámara; DNN-*.png = distrito) |
| Paletas | `~/PanemArte/paletas/dN.png` |
| Salidas | `~/PanemArte/generated/<nombre>/` (raw, guía, art, preview, `_vN_mundo.png`, `.json` con semilla) |

Si ComfyUI no responde: abrir Comfy Desktop y esperar a `curl -s 127.0.0.1:8188/system_stats`.
Pico ≈ 8–10 GB con `--batch 3`; generar en secuencia, nunca en paralelo.

## Herramientas

```bash
PY=~/ComfyUI-Installs/ComfyUI/ComfyUI/.venv/bin/python3
S=~/.claude/skills/panem-art-director/scripts
REF=~/PanemArte/ref/Panem-para-Claude
"$PY" -I $S/panem_gen.py --kind edificio|personaje|objeto|terreno|interior --name X --art WxH [opciones]
"$PY" -I $S/make_palette.py --ref $REF/02-Ampliacion/D09-cereales.png --crop 0,80,1402,790 --colors 64 --out ~/PanemArte/paletas/d9.png
"$PY" -I $S/contact_sheet.py salida.png a.png b.png ... --h 300
```

`panem_gen.py` (workflow `workflows/pixel_sprite_api.json`, solo nodos nativos): SDXL + pixel-art-xl + LCM
(8 pasos, cfg 1.6) → BiRefNet → reducción a `--art` → cuantizado → `--palette` → limpieza de islas → ×2.
Opciones clave: `--ref LAMINA --ref-crop x,y,w,h` (guía img2img), `--ref-cutout` (aísla el sujeto de la
guía), `--ref-hue-map 205:12` (recolorea tonos de la guía, p. ej. tejado azul → teja), `--ref-gray`,
`--denoise 0.6–0.8`, `--pad 0.08`, `--batch 3`, `--seed`, `--trim` (objetos/personajes), `--keep-bg`.

## Recetas probadas (D9)

- **Casa obrera** (aprobada como candidata): guía CAMARA-04 `--ref-crop 522,484,176,126 --ref-cutout
  --ref-hue-map 205:12 --pad 0.08 --denoise 0.7 --art 100x76`, prompt de teja terracota gastada, revoque
  crema agrietado, zócalo de piedra, ventanas encendidas, hollín. Negativo `blue roof, slate roof, trees, people`.
  - Sin guía, SDXL hace fachadas frontales que llenan el lienzo → rechazado.
  - Guía en color sin recolorear → copia el color de la lámina (tejado azul).
  - Guía en gris → todo gris.
- **Regla de oro de nitidez**: pixel-art-xl dibuja «píxeles» de ~8 px a 1024. Reducir SIEMPRE ≈÷8
  (`--art 128x128` para un lienzo 1024). Reducir un objeto que llena el lienzo a 20–30 px lo emborrona → rechazado.
- **Objetos y personajes en HOJA**: un solo lienzo con varias piezas pequeñas separadas sobre blanco
  (`--raw-prompt`, `--art 128x128 --scale 1`) y luego `split_sheet.py … --join 0 --scale 2`. Salen nítidos y
  coherentes entre sí. Probado: hoja de trabajadores (37 piezas) y de barriles/tinas (21).
  Pedir pocos tipos por hoja: con 6 tipos el modelo repite el más fácil (barriles).
- Retrato/busto en vez de cuerpo entero si el lienzo es para una sola figura → usar hojas.
- **NPC = estilo A1 (obligatorio)**: hojas txt2img de muchas figuras salen diminutas y empastadas → rechazado.
  Receta buena: guía `A1-elegir-columna-izquierda.png --ref-crop 20,220,470,660 --ref-cutout --pad 0.04
  --denoise 0.62 --art 96x136 --scale 1` (5 figuras, cara grande y ojos del A1), y luego split. Función `npc()`
  en `queue_batch.py`. Protagonista: denoise 0.45. `--front` adelanta el trabajo en la cola.
- Terreno: guía img2img con el suelo del collage sale ordenado pero el trigo parece losas; pendiente de mejorar.
- Escala pendiente de decidir (ROADMAP): con la casa a 100 px de arte la puerta queda por debajo del A1.

## ControlNet Union y DMD2 (probado 2026-12-07)

- `--acelerador dmd2 --steps 4 --cfg 1`: ~53 s/imagen frente a ~70 s con LCM. Más nítido y mejores caras;
  en edificios obedece algo menos al texto.
- `--control canny --control-strength 0.75 --denoise 0.85` + `--ref` (modelo `controlnet-union-sdxl-promax`):
  la FORMA de la lámina manda. Silo del D09 (`--ref-crop 296,88,256,214`): sale el silo de verdad.
  - Lo que haya en la guía (personas, barriles) también sale: recortar la guía para que no los incluya.
  - `--ref-cutout` falla si el edificio llena la viñeta (BiRefNet aísla a la persona de delante): sin cutout.
- **Marcha**: guía `~/PanemArte/ref/guia_andar_d09.png` (fila «Caminar» del D09: frente, espalda, derecha,
  izquierda × 4) + `--control canny 0.8 --denoise 0.6 --art 88x164 --scale 1`: mismo chico en 16 fotogramas
  con las piernas en movimiento. **No usar la paleta d12 con el protagonista** (le quita el verde): paleta
  propia del A1 o sin `--palette`.

## Tipos de pieza

| Tipo | `--kind` | Notas |
|---|---|---|
| Edificio | edificio | ancho = casillas × 20 px de arte; guía CAMARA-04 o collage; puerta abajo |
| Personaje / NPC | personaje | 24×32 arte; frente primero, luego espalda/perfil con la misma semilla y guía del frame |
| Spritesheet / animación | personaje | cada frame se guía (img2img, denoise 0.35–0.5) desde el frame aprobado; montar hoja por código |
| Terreno / tileset | terreno | piezas grandes de suelo de una pieza (como `suelo.png` del motor) |
| Objetos | objeto | `--trim`; tamaños en ART_DIRECTION §3 |
| Interiores | interior | guía de la viñeta interior del collage |

## Integración en el juego (solo con aprobación)

1. Copiar la pieza aprobada a `~/Panem/public/arte/<dN>/<id>.png` con la huella del manifiesto
   (`manifiesto.json`: `w`, `h`, `casillas`, `puerta`, `luces`); actualizar `h`/`luces` si cambian.
2. Optimizar PNG (paleta indexada, `optimize=True`).
3. `npm run dev`, captura en el juego, comparar con la lámina, QA §9; `npx tsc --noEmit && npx vitest run`.
4. Commit descriptivo en una rama `arte/...`. Nunca subir `~/PanemArte/generated` ni modelos.

## Herramientas de integración

- `integrar_arte.py APROBADO.json [--simular]`: ver docstring (formato del JSON). Centra en la huella, calcula
  `puerta`/`chimenea` desde px, detecta luces, respalda y compone `~/PanemArte/integracion/<grupo>_antes_despues.png`.
- `montar_hoja.py NOMBRE --frente … --izquierda … --espalda … [--derecha …] [--frame auto]`: hoja del motor
  (frente/izquierda/derecha/espalda × 4). Refleja izquierda↔derecha si falta una. Revisión en `~/PanemArte/integracion/`.

## Vista previa

`build_preview.py escena.json DIR` (ejemplo: `~/PanemArte/preview/d9/escena.json`). `~/PanemArte/preview/` compone piezas aprobadas sobre el terreno a escala de motor (960×540) para que el
propietario las valide antes de integrarlas (`build_preview.py`).
