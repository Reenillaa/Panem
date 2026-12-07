# Panem · instrucciones para Claude

RPG 2D de navegador (TypeScript + Vite) inspirado en los RPG de Pokémon de DS, ambientado en Panem.
Estado y siguientes pasos: `ROADMAP.md`. Dirección artística vinculante: `ART_DIRECTION.md`.
Diseño de juego: `Prompt-maestro-Panem.md` (fuera del repo, en `~/PanemArte/ref/Panem-para-Claude/`).

## Reglas de arte (no negociables)

- **Todo recurso artístico original se genera con modelos de IA en ComfyUI local** usando la skill
  `panem-art-director` (`~/.claude/skills/panem-art-director`). Nunca con APIs de pago ni servicios en la nube.
- **Prohibido** como arte del juego: sprites o tiles dibujados por código, matrices de píxeles escritas a mano,
  Canvas/SVG que simulen pixel art, rectángulos o formas para edificios o personajes, provisionales
  presentados como definitivos. Los scripts `scripts/py/arte_*.py` y `src/art/*.ts` son **legado**: no se
  amplían; su salida se sustituye pieza a pieza por arte generado.
- El código **sí** puede procesar imágenes generadas: recortar, quitar fondo, paletizar, escalar ×2,
  crear atlas/hojas, componer previsualizaciones y renderizar.
- Perspectiva **cenital ¾ de RPG de DS** (HGSS/Blanco y Negro), nunca isométrica. Escala: casilla 40 px,
  píxel de arte = 2 px de mundo. Detalle en `ART_DIRECTION.md`.
- Cada pieza pasa el control de calidad de `ART_DIRECTION.md §9` y se **mira** (Read del PNG) antes de integrarla.
- Generar poco y validar: no producir lotes grandes sin que el propietario apruebe la dirección.

## Rutas fuera del repositorio (no subir)

| Qué | Dónde |
|---|---|
| ComfyUI Desktop | `~/ComfyUI-Installs/ComfyUI/ComfyUI`, servidor `127.0.0.1:8188` |
| Modelos | `~/ComfyUI-Shared/models` |
| Salidas brutas y candidatas | `~/PanemArte/generated/<pieza>/` |
| Paletas por distrito | `~/PanemArte/paletas/` (copia aprobada en `arte-ia/paletas/`) |
| Láminas de referencia (87 MB) | `~/PanemArte/ref/Panem-para-Claude/` |

## Código

- `npm run dev` (juego en :5173), `npx tsc --noEmit`, `npx vitest run` (34 pruebas), `npm run pages`.
- Conservar mecánicas, datos, progresión y arquitectura: el cambio de arte no justifica reescribir sistemas.
- Las piezas de distrito se cargan desde `public/arte/<dN>/*.png` + `manifiesto.json`
  (`casillas`, `puerta`, `luces`, `h`, `w`): sustituir el PNG respetando su huella permite integrar sin tocar código.

## Git y despliegue

- Trabajar en ramas (`arte/...`, `feat/...`); `main` publica GitHub Pages (`docs/`).
- **Producción = GitHub Pages** (desde 2026-12-07): `main` publica `docs/` (`npm run pages`). Hostinger ya no se
  usa para Panem. **No tocar** fernandorenilla.es ni otros sitios. **Permiso permanente del dueño (2026-12-07)**
  para fusionar en `main` y regenerar `docs/` sin preguntar: hacerlo solo con `tsc` y las pruebas en verde y
  tras probar en local (`npm run dev`).
- Nunca subir modelos, salidas brutas, `api/config.php` ni `.env`.
