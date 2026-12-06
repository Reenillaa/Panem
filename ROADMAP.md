# Roadmap de Panem

Estado real auditado el 2026-12-06 (rama `arte/comfyui-d9`, base `main` f993e50). Historial detallado de
tareas anteriores en `PLAN.md`; decisiones de arte en `ART_DIRECTION.md`.

## Resumen

El **juego funciona**: el código compila (`tsc` sin errores) y pasan **34/34 pruebas**. Hay cinco zonas
jugables (D12, D11, D10, D9 y la Arena del bosque) unidas por tren. **Todo el arte de escenarios está
dibujado por código** (≈8 900 líneas en `scripts/py/arte_*.py`, `kit.py` y `src/art/*.ts`, que generan
≈500 PNG en `public/arte/`). Ese arte es el que no alcanza la calidad buscada y **se sustituye** por arte
generado con IA (ComfyUI). Las mecánicas, datos y arquitectura **se conservan**.

## Terminado (se conserva)

- Motor: vista 960×540 con escalado entero, casillas de 40 px, movimiento por casillas en 4 direcciones,
  colisiones, puertas, interiores, luces de atardecer, carga de piezas por manifiesto (`src/engine`, `src/world`).
- Sistemas: historia y capítulos, motor genérico de distritos (conflicto, pistas, decisión, Cosecha,
  edición/arena, regreso, tren), simulación determinista por semilla, combate, minijuegos de trabajo,
  tienda, reputación, guardado local y en servidor (`src/game`, `src/ui`, `src/guardado.ts`).
- Datos y planos fijos de D12, D11, D10, D9, D8 (solo plano) y Arena del bosque.
- Servidor Node (`server/`) y API PHP equivalente para Hostinger (`api/`). Build de GitHub Pages en `docs/`.
- UI con el estilo de las láminas (paneles, serif Alegreya, botones) y pantalla de título con MENU.png.

## Funciona parcialmente

- **A1 (protagonista)**: extraído de la lámina aprobada, pero perfil/espalda/piernas retocados por código y
  con densidad 1:1 distinta del resto (2:1). Revisar: regenerar con IA en 24×32 de arte o aprobar la excepción.
- **NPC** (rubio, melena): recoloreados por capas; faltan oficios, vigilantes y variedad.
- Interacción: falta el aviso «E · acción», brillo en lo usable y salidas señalizadas.
- Mapa general (tecla M) con ATLAS: no existe todavía. El mundo debe ser **un mapa regional conectado** estilo DS.
- Trabajo del carbón: sin animación real.

## Hay que rehacer (arte)

| Zona | Piezas actuales (código) | Prioridad |
|---|---|---|
| D9 Cereales | 113 | **1 — en curso** |
| D12 Minero | 121 | 2 |
| D11 Agricultura | 114 | 3 |
| D10 Ganadería | 123 | 4 |
| Arena del bosque | 30 | 5 |
| Interiores de todos los distritos | incluidos arriba | con cada distrito |

## Distrito 9 — plan de arte

1. [x] Pipeline ComfyUI local probado en este Mac (SDXL + pixel-art-xl + LCM + BiRefNet, MPS).
2. [x] Paleta del D9 extraída de D09-cereales.png y apagada al tono adulto.
3. [~] **Muestra de validación** generada (casa obrera, hoja de 37 trabajadores, hoja de 21 objetos,
       terreno provisional) y vista previa en `~/PanemArte/preview/d9/index.html` → **falta aprobación** y
       decidir la escala personaje/edificio (ART_DIRECTION §3).
4. [ ] Tras aprobar: silos, granero, fábrica de procesado, cooperativa, Salón Cívico, molino, mercado,
       vallas, vegetación, maquinaria, vigilantes, mobiliario urbano, interiores.
5. [ ] Hojas de marcha 4 direcciones para trabajador y vigilante.
6. [ ] Integración: sustituir PNG de `public/arte/d9` respetando el manifiesto; capturas en el juego; QA.
7. [ ] Después: D12 con el mismo flujo.

## Después del arte

- Mapa regional conectado (estilo DS) con todos los distritos y el Capitolio.
- D8 → D1 y Capitolio con el patrón plano + datos + constructor, ya con arte generado.
- Despliegue: entorno de pruebas → aprobación → panem.fernandorenilla.es.

## Contexto que falta

- La sesión de Claude Code en la nube que construyó D9–D12 no se ha recuperado (Teleport cancelado). Su trabajo
  está todo en `origin/main`. No hay ramas sin fusionar salvo `codex/distrito-09` (un D9 alternativo de Codex,
  anterior al D9 de `main`).
- Existe una historia antigua sin ancestro común (clon de Claude Desktop, 11 commits del 06-dic de madrugada)
  con `docs/DECISIONES.md`, `docs/DESPLIEGUE.md`, `.hostinger/site.json` y el flujo de Pages que no están en `main`.
