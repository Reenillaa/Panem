import { defineConfig, Plugin } from 'vite';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Solo en desarrollo: POST /__captura?nombre=x guarda el PNG del lienzo del juego
// en assets/capturas (capturas reales a resolución interna para QA visual).
function capturas(): Plugin {
  return {
    name: 'panem-capturas',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__captura', (req, res) => {
        const nombre = (new URL(req.url ?? '', 'http://x').searchParams.get('nombre') ?? 'captura').replace(/[^a-z0-9_-]/gi, '');
        const parts: Buffer[] = [];
        req.on('data', (c: Buffer) => parts.push(c));
        req.on('end', () => {
          mkdirSync('assets/capturas', { recursive: true });
          writeFileSync(`assets/capturas/${nombre}.png`, Buffer.concat(parts));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [capturas()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:8787' } },
  build: {
    outDir: 'dist', assetsInlineLimit: 0,
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), prueba: resolve(__dirname, 'prueba-a1.html') } },
  },
  test: { environment: 'node' },
} as any);
