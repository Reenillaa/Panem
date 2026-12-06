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
- [ ] UI con el estilo de las láminas (UI-tienda-diario-reputacion, UI-fases-y-cosecha, EDITOR, MENU, UI-dialogos-C-y-A):
      marco marrón oscuro con borde dorado, cabecera con laureles + Capitolio, banderín granate con espiga,
      botones dorados/naranja, tipografía serif clara para títulos.
- [ ] Pantalla de título con MENU.png (permitido: "su encuadre es solo para el menú").
- [ ] Edificios singulares del 12 en el mismo estilo (plaza y Ayuntamiento, panadería, clínica, Hob,
      Estación de Carbón, vestuarios, estación de tren) a partir de D12-collage.
- [ ] Interiores del 12 con el estilo del collage (casa, panadería, clínica, Hob, Ayuntamiento, vestuarios).
- [ ] Arena del bosque con ARENA-bosque.png.
- [ ] Distrito 11 → 1 y Capitolio (02-Ampliacion), en el orden del prompt maestro.
- [ ] Despliegue: `npm run pages` (GitHub Pages en /docs) y Hostinger (panem.fernandorenilla.es).

## Cómo continuar (sesión automática)

1. `git pull`; si faltan las láminas en el contenedor, pedirlas al propietario (no inventar arte).
2. Coger la primera casilla sin marcar de «Estado», hacerla, comprobar con capturas
   (Playwright contra `npx vite`) comparándolas con la lámina correspondiente.
3. `npx tsc --noEmit && npx vitest run && npm run pages`, commit y push a `main`.
