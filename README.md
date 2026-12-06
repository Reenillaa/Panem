# Panem · Capítulo 1

RPG narrativo 2D de navegador en pixel-art: el Distrito 12, la Cosecha, la preparación y la Arena.

- **Jugar:** https://panem.fernandorenilla.es

## Estructura

| Carpeta | Qué hay |
|---|---|
| `src/` | Código del juego (TypeScript + Vite): motor, arte procedural, mapas, historia, minijuegos, guardado |
| `assets/sprites/` | Fuentes editables `.aseprite` del A1 y de las bases de NPC |
| `public/sprites/` | Hojas PNG + JSON exportadas desde los `.aseprite` (`npm run sprites`) |
| `scripts/` | Exportación de sprites, importación de poses y simulación por semilla |
| `tests/` | 18 pruebas: semillas, decisiones opuestas, guardado con conflicto |
| `server/index.mjs` | Servidor Node (Express): sirve `dist/` y la API. MySQL con `DB_HOST/DB_USER/DB_PASSWORD/DB_NAME`, o JSON en `data/` |
| `api/` | La misma API en PHP para Hostinger (hosting sin Node). Credenciales en `api/config.php`, solo en el servidor |
| `docs/` | Build estático publicado en GitHub Pages |

## Comandos

```bash
npm install
npm run dev        # juego en http://localhost:5173 (en otra terminal: npm start para la API)
npm test           # pruebas
npm run build      # build de producción en dist/
npm run pages      # regenera docs/ para GitHub Pages
npm run sim        # solo las pruebas de simulación
```

En GitHub Pages no hay PHP: allí el juego guarda en local (sin cuentas). Las cuentas y el guardado en la nube funcionan en Hostinger.

`npm run art` y `npm run npc:importar` dependen de archivos que no están en el repositorio (`scripts/export-art.ts`, `scripts/py/npc_bases.py` y las láminas de referencia).
