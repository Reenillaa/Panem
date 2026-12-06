// Interiores del 12 (fila central del D12-collage): pared alta de madera o piedra,
// suelo de tablas o losas y muebles con luz cálida. Misma casilla de 40 px.
import { Raster, noise2, shade } from './raster';
import { TILE, OUT, paintWindow, paintPost } from './d12';
import type { Pieza } from './plaza';

export type Pared = 'madera' | 'piedra' | 'mina' | 'revoque';

/** Pared del fondo: 2 casillas de alto (se ve de frente, como la fachada). */
export function pared(wTiles: number, kind: Pared, seed = 3): Raster {
  const W = wTiles * TILE, H = 2 * TILE;
  const r = new Raster(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c: string;
    const n = noise2(x, y, seed);
    if (kind === 'madera') {
      const b = Math.floor(x / 10), lx = x % 10;
      const base = ['#5a4030', '#634635', '#563d2e', '#6a4c38'][Math.floor(noise2(b, 0, seed) * 4)];
      c = lx === 0 ? '#2e2019' : lx === 1 ? shade(base, 0.08) : n > 0.93 ? shade(base, -0.1) : base;
      if (y % 40 === 39) c = '#3a2a20';
    } else if (kind === 'piedra' || kind === 'mina') {
      const row = Math.floor(y / 10), off = (row % 2) * 11, lx = (x + off) % 22, ly = y % 10;
      const k = noise2(Math.floor((x + off) / 22), row, seed);
      const base = kind === 'mina' ? (k < 0.5 ? '#2e2a2c' : '#363134') : (k < 0.33 ? '#6e665d' : k < 0.66 ? '#766d63' : '#665e56');
      c = lx === 0 || ly === 9 ? (kind === 'mina' ? '#161314' : '#3a3331') : ly === 0 ? shade(base, 0.12) : n > 0.94 ? shade(base, -0.1) : base;
    } else {
      c = n > 0.92 ? '#a49a8a' : n < 0.05 ? '#8a8072' : '#b0a694';
      if (y > H - 26) c = shade(c, -0.25);
    }
    r.set(x, y, c);
  }
  // zócalo y sombra al pie
  if (kind !== 'mina') { r.rect(0, H - 8, W, 6, kind === 'madera' ? '#3e2c20' : '#4a423e'); r.hline(0, H - 8, W, '#7a5e48'); }
  r.hline(0, H - 2, W, OUT); r.hline(0, H - 1, W, '#00000066');
  r.tint(0, 0, W, 6, '#000000', 0.45);
  return r;
}

export function ventanaInterior(r: Raster, x: number, y: number, noche = false) { paintWindow(r, x, y, !noche); }

function mueble(w: number, h: number) { return new Raster(w, h); }

export function cama(): Pieza {
  // 1 x 2 casillas, manta de cuadros
  const r = mueble(40, 92);
  r.rect(2, 4, 36, 86, OUT); r.rect(3, 5, 34, 84, '#5a4030');
  r.rect(5, 8, 30, 14, '#e8e0cc'); r.hline(5, 21, 30, '#b8ae98'); r.rect(7, 10, 10, 4, '#f6f0e0');
  for (let y = 24; y < 86; y++) for (let x = 5; x < 35; x++) {
    const cx = Math.floor((x - 5) / 6) % 2, cy = Math.floor((y - 24) / 6) % 2;
    let c = cx ^ cy ? '#4e5a6e' : '#6a7a8c';
    if ((x - 5) % 6 === 0 || (y - 24) % 6 === 0) c = '#3a4454';
    if (y === 24) c = '#8a9aac';
    r.set(x, y, c);
  }
  return { r, oy: -12 };
}

export function literas(): Pieza {
  const r = mueble(44, 120);
  paintPost(r, 1, 0, 118); paintPost(r, 36, 0, 118);
  for (const by of [14, 70]) {
    r.rect(4, by, 36, 30, OUT); r.rect(5, by + 1, 34, 28, '#5a4030');
    r.rect(7, by + 3, 30, 8, '#d8d0bc');
    for (let y = by + 12; y < by + 28; y++) for (let x = 7; x < 37; x++) r.set(x, y, ((x >> 2) + (y >> 2)) % 2 ? '#5a6a7e' : '#7a8a9a');
  }
  return { r, oy: -80 };
}

export function estufa(lit = true): Pieza {
  const r = mueble(40, 96);
  r.rect(16, 0, 8, 46, '#2a2628'); r.vline(17, 0, 46, '#4a4448'); r.frame(15, 0, 10, 46, OUT);
  r.rect(4, 44, 32, 46, OUT); r.rect(5, 45, 30, 44, '#2e2a2c'); r.hline(5, 45, 30, '#5a5458');
  r.rect(10, 58, 20, 18, '#1a1617'); r.frame(9, 57, 22, 20, '#4a4448');
  if (lit) for (let j = 0; j < 16; j++) for (let i = 0; i < 18; i++) {
    const f = noise2(i, j, 7) + j / 16;
    if (f > 0.7) r.set(11 + i, 59 + j, j > 10 ? '#f4c45e' : f > 1.2 ? '#ffe39a' : '#e3793a');
  }
  for (const lx of [6, 30]) r.rect(lx, 88, 4, 6, '#2a2628');
  return { r, oy: -56 };
}

export function mesa(w = 2): Pieza {
  const W = w * TILE - 8, r = mueble(W, 50);
  r.rect(0, 6, W, 22, OUT); r.rect(1, 7, W - 2, 20, '#7a5a40');
  for (let x = 1; x < W - 1; x += 12) r.vline(x, 7, 20, '#5e4430');
  r.hline(1, 7, W - 2, '#9a7856'); r.rect(1, 27, W - 2, 6, '#4e3a2a');
  for (const lx of [3, W - 7]) { r.rect(lx, 33, 4, 16, '#4e3a2a'); r.frame(lx - 1, 33, 6, 16, OUT); }
  return { r, oy: -10 };
}

export function silla(): Pieza {
  const r = mueble(24, 44);
  r.rect(3, 0, 18, 20, OUT); r.rect(4, 1, 16, 18, '#6a4c36'); r.hline(4, 1, 16, '#8a6a4c');
  r.rect(2, 20, 20, 8, OUT); r.rect(3, 21, 18, 6, '#7a5a40');
  for (const lx of [4, 17]) r.rect(lx, 28, 3, 14, '#4e3a2a');
  return { r, oy: -4 };
}

export function estanteria(w = 2, contenido: 'libros' | 'tarros' | 'pan' = 'libros'): Pieza {
  const W = w * TILE - 4, H = 96, r = mueble(W, H);
  r.rect(0, 0, W, H, OUT); r.rect(1, 1, W - 2, H - 2, '#4e3828');
  for (let k = 0; k < 4; k++) {
    const y = 6 + k * 22;
    r.rect(3, y, W - 6, 18, '#2e2019');
    r.rect(1, y + 18, W - 2, 4, '#6a4c36'); r.hline(1, y + 18, W - 2, '#8a6a4c');
    let x = 5;
    while (x < W - 10) {
      const n = noise2(x, k, 13);
      if (contenido === 'libros') {
        const bw = 4 + Math.floor(n * 4), bh = 12 + Math.floor(noise2(x, k, 14) * 5);
        r.rect(x, y + 18 - bh, bw, bh, ['#7a3a2e', '#3e5a4a', '#5a4a7a', '#8a6a3a', '#4a4e5a'][Math.floor(n * 5)]);
        r.vline(x, y + 18 - bh, bh, OUT); x += bw + 1;
      } else if (contenido === 'tarros') {
        r.rect(x, y + 6, 8, 12, OUT); r.rect(x + 1, y + 7, 6, 10, ['#9ab0a0', '#c8b070', '#b07a5a', '#a0a8b8'][Math.floor(n * 4)]); r.rect(x + 1, y + 5, 6, 2, '#6a5a4a'); r.set(x + 2, y + 9, '#f0f0e0'); x += 11;
      } else {
        for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const e = ((i - 5.5) / 6) ** 2 + ((j - 3.5) / 3.5) ** 2; if (e <= 1) r.set(x + i, y + 11 + j, j < 2 ? '#f0c070' : '#c98a3e'); }
        x += 14;
      }
    }
  }
  return { r, oy: -56 };
}

export function mostrador(w: number, conPan = false): Pieza {
  const W = w * TILE, r = mueble(W, 56);
  r.rect(0, 8, W, 46, OUT); r.rect(1, 9, W - 2, 44, '#6a4c36');
  for (let x = 1; x < W - 1; x += 14) r.vline(x, 20, 33, '#4e3828');
  r.rect(1, 9, W - 2, 10, '#8a6a4c'); r.hline(1, 9, W - 2, '#a8865e'); r.hline(1, 19, W - 2, '#3e2c20');
  if (conPan) for (let k = 0; k < w * 3; k++) {
    const px = 6 + k * 13;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const e = ((i - 4.5) / 5) ** 2 + ((j - 3) / 3) ** 2; if (e <= 1) r.set(px + i, 3 + j, j < 2 ? '#f0c070' : j > 3 ? '#8e5426' : '#c98a3e'); }
  }
  return { r, oy: -16 };
}

export function horno(): Pieza {
  const r = mueble(80, 100);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 80; x++) {
    const d = ((x - 40) / 40) ** 2 + (Math.max(0, 40 - y) / 40) ** 2;
    if (d > 1) continue;
    const row = Math.floor(y / 7), off = (row % 2) * 6, lx = (x + off) % 12, ly = y % 7;
    let c = noise2(Math.floor((x + off) / 12), row, 3) > 0.5 ? '#8a4a32' : '#7a4230';
    if (lx === 0 || ly === 6) c = '#3e221a';
    r.set(x, y, c);
  }
  r.outline(OUT);
  for (let j = 0; j < 26; j++) for (let i = 0; i < 36; i++) {
    const d = ((i - 18) / 18) ** 2 + (Math.max(0, 12 - j) / 12) ** 2;
    if (d > 1) continue;
    const f = noise2(i, j, 4) + j / 26;
    r.set(22 + i, 56 + j, f > 1.1 ? '#ffe39a' : f > 0.8 ? '#f4a040' : f > 0.5 ? '#c8582a' : '#3a1a12');
  }
  return { r, oy: -60 };
}

export function alfombra(w: number, h: number): Pieza {
  const W = w * TILE - 10, H = h * TILE - 10, r = mueble(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const b = Math.min(x, y, W - 1 - x, H - 1 - y);
    let c = b < 3 ? '#5a2a26' : b < 6 ? '#c9a46a' : ((x >> 3) + (y >> 3)) % 2 ? '#8a3a32' : '#7a3029';
    if (b >= 6 && (x + y) % 16 === 0) c = '#c9a46a';
    r.set(x, y, c);
  }
  return { r, oy: 5 };
}

export function camilla(): Pieza {
  const r = mueble(80, 52);
  r.rect(0, 10, 80, 24, OUT); r.rect(1, 11, 78, 22, '#e8e2d4'); r.hline(1, 11, 78, '#fbf8f0'); r.rect(4, 13, 16, 8, '#ffffff');
  r.rect(1, 33, 78, 5, '#8a8a92');
  for (const lx of [4, 72]) r.rect(lx, 38, 4, 12, '#5a5a62');
  return { r, oy: -12 };
}

export function cortina(w: number): Pieza {
  const W = w * TILE, r = mueble(W, 80);
  r.rect(0, 0, W, 5, '#6a4c36'); r.hline(0, 0, W, OUT);
  for (let y = 5; y < 78; y++) for (let x = 0; x < W; x++) {
    if (x > W * 0.3 && x < W * 0.7 && y > 10) continue;
    const fold = Math.sin(x / 3) > 0.3;
    r.set(x, y, fold ? '#8a3a32' : '#6e2c26');
  }
  return { r, oy: -40 };
}

export function taquillas(n = 4): Pieza {
  const W = n * 22 + 2, r = mueble(W, 100);
  for (let k = 0; k < n; k++) {
    const x = 1 + k * 22;
    r.rect(x, 0, 22, 96, OUT); r.rect(x + 1, 1, 20, 94, '#5e646e'); r.vline(x + 1, 1, 94, '#7e848e'); r.vline(x + 20, 1, 94, '#454a52');
    for (let j = 0; j < 4; j++) r.hline(x + 5, 8 + j * 3, 12, '#3a3e46');
    r.rect(x + 16, 46, 2, 8, '#c8c8d0');
  }
  return { r, oy: -56 };
}

export function estandarte(): Pieza {
  const r = mueble(64, 96);
  r.rect(0, 0, 64, 6, '#5e4836'); r.hline(0, 0, 64, '#c99b45');
  for (let y = 6; y < 92; y++) for (let x = 4; x < 60; x++) {
    if (y > 78 && Math.abs(x - 32) > (92 - y) * 2.1) continue;
    let c = x < 8 ? '#5e3a62' : x > 55 ? '#2f1a33' : '#46284b';
    if (x === 7 || x === 56) c = '#c99b45';
    r.set(x, y, c);
  }
  // emblema: espigas en laurel
  for (let k = 0; k < 7; k++) { r.rect(24, 22 + k * 6, 5, 4, '#e0b45a'); r.rect(35, 22 + k * 6, 5, 4, '#e0b45a'); }
  r.vline(32, 18, 48, '#e0b45a'); r.rect(29, 14, 7, 6, '#f4d890');
  return { r, oy: -56 };
}

export function escritorio(): Pieza {
  const r = mueble(120, 60);
  r.rect(0, 6, 120, 52, OUT); r.rect(1, 7, 118, 50, '#5a3e2c');
  r.rect(1, 7, 118, 12, '#7a5640'); r.hline(1, 7, 118, '#9a7656');
  for (const px of [10, 80]) { r.rect(px, 24, 30, 26, '#4e3626'); r.frame(px, 24, 30, 26, '#3a281c'); r.rect(px + 13, 34, 4, 2, '#c99b45'); }
  r.rect(30, 0, 22, 9, '#efe6cf'); r.frame(30, 0, 22, 9, '#8a7a64');
  r.rect(70, 1, 8, 7, '#3a3134');
  return { r, oy: -20 };
}

export function planta(): Pieza {
  const r = mueble(32, 50);
  r.rect(8, 32, 16, 16, OUT); r.rect(9, 33, 14, 14, '#8a4a32'); r.hline(9, 33, 14, '#a8603e');
  for (let k = 0; k < 40; k++) {
    const a = noise2(k, 0, 3) * Math.PI - Math.PI, l = 8 + noise2(k, 1, 3) * 14;
    for (let t = 0; t < l; t++) r.set(16 + Math.cos(a) * t * 0.7, 32 + Math.sin(a) * t, t > l - 4 ? '#7a9a42' : '#4e6a2c');
  }
  return { r, oy: -14 };
}

export function puntal(): Pieza {
  // entibado de mina: dos postes y viga (1 casilla de fondo, 3 de ancho)
  const W = 3 * TILE, r = mueble(W, 96);
  paintPost(r, 4, 10, 86); paintPost(r, W - 11, 10, 86);
  r.rect(0, 4, W, 10, '#5a4432'); r.hline(0, 4, W, '#7a5e44'); r.frame(0, 3, W, 12, OUT);
  return { r, oy: -56 };
}

export function escombros(seed: number): Pieza {
  const r = mueble(44, 40);
  for (let k = 0; k < 9; k++) {
    const cx = 6 + noise2(k, 0, seed) * 32, cy = 12 + noise2(k, 1, seed) * 22, rr = 5 + noise2(k, 2, seed) * 6;
    for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) {
      if (i * i + j * j > rr * rr) continue;
      const l = -(i + j) / rr;
      r.set(cx + i, cy + j, l > 0.4 ? '#6a6266' : l > -0.3 ? '#4a4448' : '#343034');
    }
  }
  r.outline(OUT);
  return { r, oy: -6 };
}

export function lamparaMina(): Pieza {
  const r = mueble(16, 24);
  r.rect(7, 0, 2, 6, '#2a2224'); r.rect(3, 6, 10, 12, OUT); r.rect(4, 7, 8, 10, '#f3c25c'); r.rect(5, 8, 3, 4, '#fff0b0');
  return { r, oy: -40 };
}

export function sacos(): Pieza {
  const r = mueble(44, 36);
  for (const [cx, cy] of [[12, 20], [30, 22], [21, 10]]) {
    for (let j = -10; j <= 10; j++) for (let i = -11; i <= 11; i++) {
      if ((i / 11) ** 2 + (j / 10) ** 2 > 1) continue;
      r.set(cx + i, cy + j, j < -4 ? '#c8b48a' : i > 5 ? '#8a7656' : '#a8946c');
    }
  }
  r.outline(OUT);
  return { r, oy: -2 };
}

export function diana(): Pieza {
  const r = mueble(40, 56);
  paintPost(r, 17, 26, 30);
  for (let j = -16; j <= 16; j++) for (let i = -16; i <= 16; i++) {
    const d = Math.hypot(i, j);
    if (d > 16) continue;
    r.set(20 + i, 18 + j, d > 14.5 ? OUT : d > 11 ? '#e8dcc0' : d > 7 ? '#b03030' : d > 3.5 ? '#e8dcc0' : '#b03030');
  }
  return { r, oy: -16 };
}

export function maniqui(): Pieza {
  const r = mueble(30, 76);
  paintPost(r, 12, 30, 44);
  r.rect(4, 16, 22, 26, OUT); r.rect(5, 17, 20, 24, '#a8946c');
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (Math.hypot(i, j) <= 8) r.set(15 + i, 8 + j, Math.hypot(i, j) > 7 ? OUT : '#c8b48a');
  r.hline(5, 28, 20, '#6a5a44');
  return { r, oy: -36 };
}
