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
- Interacción: **hecho** el aviso «E · acción» (hablar, usos, entrar/salir) y el brillo en lo que se recoge o
  necesita la historia (rama `juego/interaccion-e-integracion`; falta verlo en el navegador). Falta una flecha
  generada para las salidas del borde del mapa.
- Mapa general (tecla M) con ATLAS: **hecho** (rama `juego/mapa-general`; falta verlo en el navegador). Lámina
  `public/arte/ui/atlas.png`, marca «Estás aquí» y lista de distritos con su estado (`src/game/atlas.ts`); solo
  consulta, sin viaje rápido; en la arena no se abre. El mundo jugable sigue sin ser **un mapa regional conectado** estilo DS.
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

## Avance 2026-12-07

- Lote nocturno: 285/285 trabajos (D12 y D9, NPC, interiores, objetos, UI). Bien: casas del D12, interiores,
  NPC estilo A1, objetos, retratos. Mal: terreno (escenas, no mosaico), edificios del D9 (salen como los del
  D12), edificios especiales, mapa del mundo genérico, texto basura en título e interiores de tienda.
- DMD2 (4 pasos): −43 % de tiempo por imagen frente al lote. ControlNet Union: silo del D9 correcto y
  **marcha del protagonista en 4 direcciones × 4 pasos** (hoja de 16 fotogramas lista, sin integrar).
- Vista previa D12 con opciones de escala: `~/PanemArte/preview/d12/index.html` (recomendada la A).
- Código: aviso «E · acción» y mapa general (M) probados en el navegador.

## Integración del arte generado (herramientas listas)

- `integrar_arte.py APROBADO.json`: pieza aprobada → `public/arte/<grupo>/`, centrada en su huella, con puerta,
  chimenea y luces (ventanas encendidas detectadas) en el manifiesto, respaldo en `~/PanemArte/respaldo/` y
  comparación antes/después. `--simular` para probar.
- `montar_hoja.py`: fotogramas generados → hoja de 16 fotogramas del motor (`public/sprites/<nombre>.png/.json`).
- **Decisión de escala pendiente:** las casas nuevas miden ~148 px de alto (las actuales, 200) y los NPC guiados
  por el A1 salen de 56×88 px de mundo (el A1 actual, 48×64). Las casas nuevas además son más anchas que algunas
  huellas de `CASAS` en `src/world/d12.ts`. Se decide con la vista previa del D12.

## Mundo conectado andando (decisión 2026-12-07)

Los distritos se unen por **rutas que se recorren a pie** (estructura de Pokémon Blanco y Negro, ART_DIRECTION §3b).
1. [ ] Diseño en papel de la **Ruta 12 → 11** (alambrada del 12, bosque, pradera de hierba alta, río con
       puente, ruinas, puesto de control a la entrada del 11) y de cómo encaja con la historia (hoy se viaja en tren).
2. [x] Motor: mapas de ruta con bordes que conectan con el mapa vecino (`salidaPorBorde`), carteles. Ruta 12
       jugable (senda del tramo roto de la alambrada → bosque → pradera → río y puente → ruinas → puesto cerrado).
       Falta: arte propio de ruinas y caseta de control (hoy reutiliza tocón y caseta del andén), hierba alta animada.
3. [ ] Arte de ruta con ControlNet + mosaico sin costuras (suelo, hierba alta, agua, cornisas).
4. [ ] Rutas 11 → 10 → 9 y el mapa M actualizado con las rutas.

## Después del arte

- Mapa regional conectado (estilo DS) con todos los distritos y el Capitolio.
- D8 → D1 y Capitolio con el patrón plano + datos + constructor, ya con arte generado.
- Despliegue: GitHub Pages (`main` → `docs/`), siempre con aprobación.

## Contexto que falta

- La sesión de Claude Code en la nube que construyó D9–D12 no se ha recuperado (Teleport cancelado). Su trabajo
  está todo en `origin/main`. No hay ramas sin fusionar salvo `codex/distrito-09` (un D9 alternativo de Codex,
  anterior al D9 de `main`).
- Existe una historia antigua sin ancestro común (clon de Claude Desktop, 11 commits del 06-dic de madrugada)
  con `docs/DECISIONES.md`, `docs/DESPLIEGUE.md`, `.hostinger/site.json` y el flujo de Pages que no están en `main`.
