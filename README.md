# Panem · Capítulo 1

Juego narrativo pixel-art: el Distrito 12, la Cosecha, la preparación y la Arena.

- **Jugar:** https://panem.fernandorenilla.es
- **Estático:** `index.html`, `assets/` (build de Vite) y `sprites/`. Funciona en cualquier hosting estático (GitHub Pages incluido), pero ahí no hay PHP: las cuentas y el guardado en la nube solo funcionan en Hostinger.
- **API (`api/`):** PHP + MySQL para cuentas y partidas en la nube (cookie de sesión, revisiones con 409 ante conflicto). Copia `api/config.example.php` como `api/config.php` en el servidor con tus credenciales; ese archivo está en `.gitignore`.

> Nota: esto es el build publicado. El código fuente TypeScript original se perdió al reiniciarse el entorno de trabajo.
