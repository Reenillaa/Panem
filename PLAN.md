# Plan de producción · Panem

Fuente de verdad: `Prompt-maestro-Panem.md` y las láminas de `Panem-para-Claude/` (fuera del repo, en /home/user/ref/Panem-para-Claude:
pesan 88 MB; el arte se extrae con `scripts/py/*.py RUTA/Panem-para-Claude`).

Criterio del propietario: **el juego tiene que verse como las láminas** (mapa, casas, menús, todo),
con un solo estilo coherente: píxel de arte = 2 px de mundo, paleta común por zona, sin píxeles sueltos
(control con la skill pixel-art-studio: `quality_check.py`, objetivo ≥ 80).

## Estado

- [x] Repo con código TypeScript, servidor, API PHP, build reproducible, 18 pruebas.
- [x] Skills instaladas en `~/.claude/skills`: pixel-art-studio, pixel-art-sprites, pixel-art.
- [x] (descartado por el propietario) `scripts/py/arte_d12.py` sacaba el 12 de MAPA-12; su salida ya no se usa.
- [x] Motor: `src/engine/arte.ts` (precarga), `lienzo` en objetos del mapa, texturas de suelo de lámina.
- [x] UI base con el estilo de las láminas (`src/ui/laminas.css`, `scripts/py/arte_ui.py`): serif Alegreya,
      paneles con filete dorado y remaches, emblema y banderín de la lámina, botones con esquinas cortadas.
- [x] Pantalla de título con MENU.png y botones reales encima.

### PRIORIDAD DEL PROPIETARIO (6-dic, tarde): calidad visual antes que más distritos
Quejas (D12 y piezas comunes): suelo igual que las casas, todo plano sin efecto 3D, árboles «pegatina» con
otro estilo, cortes rectos camino/hierba, setos como escamas por capas, vallas y vías que se cortan de golpe,
sin sombras ni iluminación, poco color, mapa pequeño y sin caminos («un cuadrado con casas»), no se sabe qué
se puede usar ni dónde están las salidas, no hay mapa general para ir al siguiente distrito, la tienda no
enseña iconos (pan…) como la lámina, el trabajo del carbón sin animación y demasiado simple.
Referencias de calidad: DETALLE-04-mapa.png y CAMARA-04-mapa.png (terrazas con muros, escaleras, bordes de
hierba que se comen el empedrado, vegetación en racimos), ATLAS.png (mapa general), D12-collage.png.
- [ ] Kit: árbol y arbusto nuevos (racimos de hojas dentados, 5 tonos con luz cálida y sombra fría, contorno
      de color, raíces) y sombra pegada al pie; setos de borde continuos pintados en el suelo, sin escamas.
- [ ] Kit: bordes orgánicos camino/hierba (borde irregular, matas que pisan las piedras, bordillo y tierra);
      volver a generar d9, d10, d11 con ellos.
- [ ] D12 rehecho con plano fijo `scripts/py/d12_plano.py` más grande: calles empedradas con bordillo que
      serpentean, caminos de tierra y barro de carbón, terrazas con muros y escaleras, escoriales, hierba,
      vallas y vías con remates; suelo de una pieza con sombras y luz de atardecer; mismos puntos de historia.
- [ ] Interacción visible: aviso «E · acción» y brillo en lo usable cercano; puertas y salidas marcadas
      (felpudo iluminado, flecha, poste indicador en los bordes).
- [ ] Mapa general (tecla M) con ATLAS.png: distrito actual, ruta en tren y siguiente destino.
- [ ] Tienda con iconos de cada objeto como la lámina (pan, etc.).
- [ ] Trabajo del carbón con animación de verdad (pala, montón que baja, vagoneta que se llena) y más juego.
- [ ] Después: seguir con D8 (plano ya hecho en `scripts/py/d8_plano.py` → `src/game/d8.json`).

### DIRECCIÓN DEL PROPIETARIO (6-dic): el 12 se ve como **D12-collage.png**, no como MAPA-12
Cada lámina de distrito (D12-collage, D11…D01, CAPITOLIO-collage) se lee así:
**fila 1 = exterior / mapa** (calles empedradas, tejados de teja roja, farolas encendidas, ropa tendida,
casa verde con árboles y valla, Estación de Carbón con vagonetas y vía, Pradera con ovejas y valla de madera),
**filas 2-3 = tiendas e interiores** (Panadería con toldo a rayas, Mercado Negro con toldo rojo, Clínica,
Estación de Carbón, Vestidores; casa, dormitorio, Ayuntamiento, taberna, baños),
**fila 4 = animaciones** (caminar 4 direcciones, cargar carbón, hornear pan, hablar con «…»/«!», recoger, reparar).

- [x] `scripts/py/arte_collage.py` → `public/arte/d12c`: rampas medidas en la lámina, 15 casas (teja y pizarra,
      revoque gris/oliva/ocre o mampostería, arcos de dovelas claras, ventanas encendidas, postigos, jardineras,
      chimeneas), Panadería/Clínica/Mercado Negro con toldo y letrero, Ayuntamiento, Estación de Carbón, caseta
      del andén, bocamina, suelos (adoquín, losa, grava, hierba, Pradera, bosque, carbón, tierra), árboles,
      arbustos, ovejas, gato, valla, vía con balasto, vagonetas, barriles, cajas, sacos, macetas, tendedero, farola.
- [x] `src/world/d12.ts` con ese aspecto (misma planta y puntos de la historia: no se rompe nada).
- [x] Luz de atardecer: halos de farolas, ventanas y escaparates (manifiesto `luces`), parpadeo suave.
- [x] Interiores como las filas 2-3: pared del fondo de 3 casillas (madera, piedra, revoque con friso, mina),
      suelo de tablas/losas, muros laterales y delantero con felpudo, muebles nuevos (cama de cuadros, literas,
      estufa y horno encendidos, estanterías, mostradores, estandarte, taquillas...), faroles y cuadros, zoom x1,5.
- [x] Animaciones de la fila 4: capas de herramienta a resolución del A1 (pala con carbón, pico, martillo,
      pala de horno) en una viñeta animada dentro de los minijuegos de trabajo; bocadillos «…» (cerca),
      «!» (recado o conflicto pendiente), pan (espera pan), corazón (al entregar); brillo en hierbas por recoger.
- [x] Arena del bosque con ARENA-bosque.png. — hecha: plano fijo 64x36 calcado de la lámina (scripts/py/arena_plano.py → src/game/arena-bosque.txt), suelo de una pieza y piezas con altura (scripts/py/arte_arena.py), cueva para dormir, kit común scripts/py/kit.py
- [x] Motor genérico de distritos: `src/game/distritos.ts` (DefDistrito/Plantilla: conflicto, pistas, decisión,
      Cosecha, edición/arena, regreso con obstáculo, verja, tren al siguiente), `visibleDistrito` para el estado
      del mapa, `simularDistrito` en las pruebas (24 pruebas: 12 y 11 completos con política A y B).
- [x] Distrito 11 con D11-agricultura.png: plano fijo `scripts/py/d11_plano.py` → `src/game/d11.json` (huertos de
      naranjos, canal con puentes, acequia con compuerta, plaza con Ayuntamiento, mercado, andén), arte
      `scripts/py/arte_d11.py` → `public/arte/d11` (114 piezas: suelo de una pieza, agua con autotile, naranjos
      sanos/enfermos/mustios/tocones, casas de teja y adobe, Enfermería, Escuela con espadaña, Empaquetadora,
      Vivero, Estación, 8 interiores con muebles propios, capas de cosechar y girar la rueda), constructor en
      `src/world/distritos.ts`. El mapa cambia con el conflicto: acequia seca con candado o con agua, árboles
      enfermos o quemados, tarima de la Cosecha en la plaza. Probado el paso completo 12 → tren → 11.
- [x] Distrito 10 (D10-ganaderia.png): pueblo amurallado con torres, pradera con vacas, corral, picadero,
      establo/esquileo/veterinario/piensos/ayuntamiento/acogida; conflictos «fiebre» y «pasto»; leche robada.
- [x] Distrito 9 (D09-cereales.png): trigales con espigas, rastrojo con gavillas, girasoles, Salón Cívico,
      silos, granero rojo con trilladora, molino, cooperativa, panadería y semillas; conflictos «silo» (báscula
      trucada) y «roya» (segar o quemar el trigal); trabajos siega y trilla; hurto de grano.
- [ ] Distritos 8 → 1 y Capitolio (02-Ampliacion), mismo patrón: `dNN_plano.py` + `arte_dNN.py` + datos en
      `src/game/distritos.ts` + constructor en `src/world/distritos.ts`. Siguiente: D08-textiles.png (plano hecho; falta arte, datos y constructor) — DESPUÉS de la prioridad de calidad visual.
- [ ] Despliegue: `npm run pages` (GitHub Pages en /docs) y Hostinger (panem.fernandorenilla.es).

## Cómo continuar (sesión automática)

1. `git pull`; si faltan las láminas en el contenedor, pedirlas al propietario (no inventar arte).
2. Coger la primera casilla sin marcar de «Estado», hacerla, comprobar con capturas
   (Playwright contra `npx vite`) comparándolas con la lámina correspondiente.
3. `npx tsc --noEmit && npx vitest run && npm run pages`, commit y push a `main`.
