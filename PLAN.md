# Plan de producción · Panem

Fuente de verdad: `Prompt-maestro-Panem.md` y las láminas de `Panem-para-Claude/` (fuera del repo, en /home/user/ref/Panem-para-Claude:
pesan 88 MB; el arte se extrae con `scripts/py/*.py RUTA/Panem-para-Claude`).

Criterio del propietario: **el juego tiene que verse como las láminas** (mapa, casas, menús, todo),
con un solo estilo coherente: píxel de arte = 2 px de mundo, paleta común por zona, sin píxeles sueltos
(control con la skill pixel-art-studio: `quality_check.py`, objetivo ≥ 80).

## Estado

- [x] Repo con código TypeScript, servidor, API PHP, build reproducible, 18 pruebas.
- [x] Skills instaladas en `~/.claude/skills`: pixel-art-studio, pixel-art-sprites, pixel-art.
- [x] `scripts/py/arte_d12.py`: 17 casas (tejado de MAPA-12 + fachada con puerta a la altura del A1),
      mina, raíles, vagonetas, valla, bosque, suelos, cajas, barriles → `public/arte/d12`.
- [x] Motor: `src/engine/arte.ts` (precarga), `lienzo` en objetos del mapa, texturas de suelo de lámina.
- [x] UI base con el estilo de las láminas (`src/ui/laminas.css`, `scripts/py/arte_ui.py`): serif Alegreya,
      paneles con filete dorado y remaches, emblema y banderín de la lámina, botones con esquinas cortadas.
- [x] Pantalla de título con MENU.png y botones reales encima.

### DIRECCIÓN DEL PROPIETARIO (6-dic): el 12 se ve como **D12-collage.png**, no como MAPA-12
Cada lámina de distrito (D12-collage, D11…D01, CAPITOLIO-collage) se lee así:
**fila 1 = exterior / mapa** (calles empedradas, tejados de teja roja, farolas encendidas, ropa tendida,
casa verde con árboles y valla, Estación de Carbón con vagonetas y vía, Pradera con ovejas y valla de madera),
**filas 2-3 = tiendas e interiores** (Panadería con toldo a rayas, Mercado Negro con toldo rojo, Clínica,
Estación de Carbón, Vestidores; casa, dormitorio, Ayuntamiento, taberna, baños),
**fila 4 = animaciones** (caminar 4 direcciones, cargar carbón, hornear pan, hablar con «…»/«!», recoger, reparar).

- [ ] `scripts/py/arte_collage.py`: texturas de la fila 1 (adoquín, teja roja, piedra, madera, hierba) y
      generador de edificios completos con esas texturas (tejado de teja con cumbrera y alero, muro de piedra,
      puertas y ventanas iluminadas de la lámina a escala A1), farolas, tendederos, barriles, sacos de carbón.
- [ ] Rehacer `src/world/d12.ts` con ese aspecto: calles de adoquín estrechas, casas de teja roja, plaza,
      Estación de Carbón con vía y vagonetas, Pradera con ovejas y valla, casa verde.
- [ ] Interiores y tiendas del 12 como las filas 2-3 (suelo de madera/piedra, mostradores, rótulos con icono).
- [ ] Animaciones de la fila 4 recortadas del fondo crema: trabajar (cargar carbón, hornear, reparar), recoger,
      iconos de «…», «!», corazón, pan.
- [ ] Arena del bosque con ARENA-bosque.png.
- [ ] Distrito 11 → 1 y Capitolio (02-Ampliacion), en el orden del prompt maestro.
- [ ] Despliegue: `npm run pages` (GitHub Pages en /docs) y Hostinger (panem.fernandorenilla.es).

## Cómo continuar (sesión automática)

1. `git pull`; si faltan las láminas en el contenedor, pedirlas al propietario (no inventar arte).
2. Coger la primera casilla sin marcar de «Estado», hacerla, comprobar con capturas
   (Playwright contra `npx vite`) comparándolas con la lámina correspondiente.
3. `npx tsc --noEmit && npx vitest run && npm run pages`, commit y push a `main`.
