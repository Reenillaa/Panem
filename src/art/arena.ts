// Arte de la arena del bosque (ARENA-bosque): arbustos, matas de bayas y el arcón dorado central.
import { Raster, noise2 } from './raster';
import { TILE, OUT } from './d12';
import type { Pieza } from './plaza';

export function arbusto(seed: number): Pieza {
  const r = new Raster(44, 34);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 44; x++) {
    const d = ((x - 22) / 21) ** 2 + ((y - 20) / 14) ** 2 - noise2(x >> 2, y >> 2, seed) * 0.25;
    if (d > 1) continue;
    const l = -(x - 22) / 21 * 0.4 - (y - 20) / 14 * 0.7 + (noise2(x, y, seed + 1) - 0.5) * 0.5;
    r.set(x, y, l > 0.5 ? '#6f8a3a' : l > 0.1 ? '#566e2e' : l > -0.3 ? '#435a26' : '#31431d');
  }
  r.outline(OUT);
  return { r, oy: 4 };
}

export function bayas(seed: number): Pieza {
  const p = arbusto(seed + 5);
  for (let k = 0; k < 14; k++) {
    const x = 8 + Math.floor(noise2(k, 0, seed) * 28), y = 8 + Math.floor(noise2(k, 1, seed) * 18);
    if (!p.r.alpha(x, y)) continue;
    p.r.rect(x, y, 3, 3, '#b02a3a'); p.r.set(x, y, '#e86070');
  }
  return p;
}

export function arcon(): Pieza {
  // pabellón dorado en forma de concha abierta, 2 casillas
  const W = 2 * TILE, r = new Raster(W, 90);
  for (let y = 0; y < 86; y++) for (let x = 0; x < W; x++) {
    const nx = (x - W / 2) / (W / 2), ny = (86 - y) / 86;
    if (nx * nx + (ny - 0.1) * (ny - 0.1) * 1.4 > 1 || y < 6) continue;
    const rib = Math.floor((Math.atan2(ny, nx) / Math.PI) * 9) % 2;
    let c = rib ? '#c9963a' : '#e0b45a';
    if (ny < 0.35 && Math.abs(nx) < 0.55) c = '#2a1e14';
    if (noise2(x, y, 3) > 0.94) c = '#f4d890';
    r.set(x, y, c);
  }
  r.outline(OUT);
  // cajas de suministros en la boca
  r.rect(18, 66, 14, 12, '#8a6a48'); r.frame(18, 66, 14, 12, OUT);
  r.rect(46, 70, 16, 10, '#6a7a8a'); r.frame(46, 70, 16, 10, OUT);
  return { r, oy: -50 };
}

export function suministro(o: string): Pieza {
  const r = new Raster(26, 22);
  const col = o === 'agua' ? '#4a7a9a' : o === 'venda' || o === 'unguento' ? '#e8e2d4' : o === 'cuchillo' || o === 'honda' ? '#8a8a92' : '#a8865e';
  r.rect(2, 4, 22, 16, OUT); r.rect(3, 5, 20, 14, col); r.hline(3, 5, 20, '#ffffff55');
  r.rect(11, 5, 4, 14, '#00000033');
  if (o === 'venda' || o === 'unguento') { r.rect(11, 8, 4, 8, '#b03030'); r.rect(9, 10, 8, 4, '#b03030'); }
  return { r, oy: 16 };
}

export function paracaidas(): Pieza {
  const r = new Raster(40, 60);
  for (let y = 0; y < 18; y++) for (let x = 0; x < 40; x++) { const d = ((x - 20) / 20) ** 2 + ((18 - y) / 18) ** 2; if (d <= 1 && y < 17) r.set(x, y, (x >> 2) % 2 ? '#d8dce4' : '#b8bec8'); }
  for (const x of [2, 20, 38]) for (let y = 17; y < 44; y++) r.set(x + (20 - x) * (y - 17) / 27, y, '#8a8a92');
  r.rect(13, 42, 14, 12, '#c8ccd4'); r.frame(13, 42, 14, 12, OUT);
  return { r, oy: -10 };
}
