// Arte del Distrito 12 a la resolución interna aprobada con el A1:
// casilla = 40 px. Estilo de MAPA-12: pizarra en losetas rectangulares,
// fachada baja de piedra clara, ventanas cálidas de cuatro cristales,
// puerta de tablas y suelo de grava de carbón.
// Regla de proporción: el hueco de la puerta (74 px) queda por encima del A1 (64 px).
// Casa: huella de 4 casillas de alto (tejado 70 px + fachada 90 px).

import { Raster, noise2, shade } from './raster';
import { Rng } from '../core/rng';

export const TILE = 40;
export const OUT = '#1b1718';

export function smooth(x: number, y: number, s: number, seed: number) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy;
  const a = noise2(gx, gy, seed), b = noise2(gx + 1, gy, seed), c = noise2(gx, gy + 1, seed), d = noise2(gx + 1, gy + 1, seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Grava de carbón: base oscura en manchas, guijarros claros y alguna brizna seca. */
export function coalGravel(x: number, y: number): string {
  const b = smooth(x, y, 14, 3) * 0.7 + smooth(x, y, 5, 4) * 0.3;
  let c = b < 0.36 ? '#272324' : b < 0.6 ? '#2d2829' : b < 0.8 ? '#322d2d' : '#383232';
  const n = noise2(x, y, 7);
  if (n > 0.985) c = '#4d4541';
  else if (n > 0.972) c = '#433c39';
  else if (n < 0.015) c = '#1d1a1b';
  // guijarros de 2x2 con sombra inferior
  const px = x >> 1, py = y >> 1;
  const g = noise2(px, py, 12);
  if (g > 0.986) c = (y & 1) ? '#3a3433' : '#5b534d';
  return c;
}

export type Suelo = 'grava' | 'hierba' | 'pradera' | 'adoquin' | 'tierra' | 'madera' | 'losa' | 'roca' | 'carbon' | 'bosque' | 'agua' | 'arena' | 'nada';

/** Color del suelo en el píxel (x, y) del mundo. */
export function sueloColor(k: Suelo, x: number, y: number): string {
  const n = noise2(x, y, 7);
  switch (k) {
    case 'grava': return coalGravel(x, y);
    case 'carbon': {
      const b = smooth(x, y, 6, 21);
      let c = b < 0.4 ? '#181617' : b < 0.7 ? '#1e1b1d' : '#252123';
      if (noise2(x >> 1, y >> 1, 22) > 0.95) c = '#3a3638';
      if (n > 0.985) c = '#4c4850';
      return c;
    }
    case 'hierba': case 'pradera': case 'bosque': {
      const pal = k === 'hierba' ? ['#4a5129', '#525a2d', '#5b6332', '#6f7a38', '#3d4423']
        : k === 'pradera' ? ['#566a2c', '#5f7531', '#698036', '#7f9641', '#4a5c26']
        : ['#2f3a20', '#354124', '#3c4928', '#4a5830', '#27301b'];
      const b = smooth(x, y, 8, 9);
      let c = b < 0.4 ? pal[0] : b < 0.7 ? pal[1] : pal[2];
      const bl = noise2(x, y >> 1, 13);
      if (bl > 0.94) c = pal[3]; else if (bl < 0.04) c = pal[4];
      if (k === 'pradera') {
        const f = noise2(x >> 1, y >> 1, 33);
        if (f > 0.994) c = '#efe3a8'; else if (f > 0.990) c = '#e8c46a'; else if (f > 0.987) c = '#d9a0a0';
      }
      return c;
    }
    case 'tierra': {
      const b = smooth(x, y, 9, 5);
      let c = b < 0.35 ? '#3d332d' : b < 0.7 ? '#453a32' : '#4d4138';
      if (n > 0.975) c = '#62564a'; else if (n < 0.025) c = '#2f2723';
      return c;
    }
    case 'adoquin': {
      // adoquines irregulares 12x9 escalonados, junta oscura, brillo arriba (plaza de MAPA/collage)
      const row = Math.floor(y / 9), off = (row % 2) * 6;
      const bw = 12 + (noise2(Math.floor((x + off) / 12), row, 40) > 0.7 ? 2 : 0);
      const col = Math.floor((x + off) / 12), lx = (x + off) % 12, ly = y % 9;
      if (lx === 0 || ly === 0) return '#2c2829';
      const k2 = noise2(col, row, 41);
      const base = k2 < 0.3 ? '#625c58' : k2 < 0.65 ? '#6b6560' : k2 < 0.9 ? '#746d67' : '#5a5551';
      if (ly === 1 && lx < bw - 1) return shade(base, 0.14);
      if (ly === 8 || lx === 11) return shade(base, -0.18);
      if (noise2(x, y, 42) > 0.96) return shade(base, -0.08);
      if (noise2(x >> 2, y >> 2, 43) > 0.985) return '#4f5a33'; // musgo entre juntas
      return base;
    }
    case 'madera': {
      const row = Math.floor(y / 10), ly = y % 10;
      const off = (row * 23) % 40, seg = Math.floor((x + off) / 40), lx = (x + off) % 40;
      if (ly === 9) return '#2e2019';
      if (lx === 0) return '#3a2a20';
      const k2 = noise2(seg, row, 45);
      const base = k2 < 0.33 ? '#6a4a33' : k2 < 0.66 ? '#74533a' : '#7d5b3f';
      if (ly === 0) return shade(base, 0.1);
      if ((lx === 3 || lx === 36) && ly === 4) return '#3b2a1d';
      if (noise2(x >> 2, y, 46) > 0.9) return shade(base, -0.07);
      return base;
    }
    case 'losa': case 'roca': {
      const s2 = k === 'losa' ? 20 : 14;
      const row = Math.floor(y / s2), off = (row % 2) * (s2 / 2);
      const col = Math.floor((x + off) / s2), lx = (x + off) % s2, ly = y % s2;
      if (lx === 0 || ly === 0) return k === 'losa' ? '#3a3433' : '#1f1c1d';
      const k2 = noise2(col, row, 47);
      const base = k === 'losa' ? (k2 < 0.33 ? '#6a625c' : k2 < 0.66 ? '#726a63' : '#665e58') : (k2 < 0.5 ? '#3b3638' : '#433e40');
      if (ly === 1) return shade(base, 0.1);
      if (ly === s2 - 1 || lx === s2 - 1) return shade(base, -0.15);
      return n > 0.95 ? shade(base, -0.08) : base;
    }
    case 'agua': {
      const b = smooth(x, y, 10, 9);
      let c = b < 0.4 ? '#24505c' : b < 0.75 ? '#2a5966' : '#316372';
      const w = noise2(x >> 2, y, 48);
      if (w > 0.965) c = '#6aa2ad'; else if (w > 0.93) c = '#4a8391';
      return c;
    }
    case 'arena': {
      const b = smooth(x, y, 8, 15);
      let c = b < 0.4 ? '#8e7a58' : b < 0.75 ? '#988462' : '#a28e6b';
      if (n > 0.96) c = '#b4a07c'; else if (n < 0.04) c = '#7a6848';
      return c;
    }
    case 'nada': return '#0d0b0c';
  }
}

const BLANDO = new Set<Suelo>(['grava', 'hierba', 'pradera', 'tierra', 'bosque', 'carbon', 'arena']);
const PRIO: Partial<Record<Suelo, number>> = { carbon: 1, grava: 2, tierra: 3, arena: 3, bosque: 4, hierba: 5, pradera: 6 };

/** Pinta suelos; los bordes entre suelos blandos se mezclan con un tramado irregular. */
export function paintGround(w: number, h: number, kind: (tx: number, ty: number) => Suelo): Raster {
  const r = new Raster(w * TILE, h * TILE);
  const get = (tx: number, ty: number) => kind(Math.max(0, Math.min(w - 1, tx)), Math.max(0, Math.min(h - 1, ty)));
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    let k = get(tx, ty);
    if (BLANDO.has(k)) {
      const jx = x + Math.round((smooth(x, y, 6, 91) - 0.5) * 22), jy = y + Math.round((smooth(x, y, 6, 93) - 0.5) * 22);
      const nk = get(Math.floor(jx / TILE), Math.floor(jy / TILE));
      if (nk !== k && BLANDO.has(nk) && (PRIO[nk] ?? 0) > (PRIO[k] ?? 0)) k = nk;
    }
    r.set(x, y, sueloColor(k, x, y));
  }
  // bordillo: los suelos duros (adoquín, losa) proyectan una sombra corta sobre lo blando de abajo
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const k = kind(tx, ty);
    if (k !== 'adoquin') continue;
    const x0 = tx * TILE, y0 = ty * TILE;
    if (ty + 1 < h && BLANDO.has(kind(tx, ty + 1))) { r.hline(x0, y0 + TILE, TILE, '#1a1718'); r.hline(x0, y0 + TILE + 1, TILE, '#00000040'); }
    if (ty > 0 && BLANDO.has(kind(tx, ty - 1))) r.hline(x0, y0, TILE, '#8a827a');
    if (tx > 0 && BLANDO.has(kind(tx - 1, ty))) r.vline(x0, y0, TILE, '#3a3536');
    if (tx + 1 < w && BLANDO.has(kind(tx + 1, ty))) r.vline(x0 + TILE - 1, y0, TILE, '#3a3536');
  }
  return r;
}

/** Matas de hierba seca sobre la grava (detalle de MAPA-12). */
export function tuft(r: Raster, x: number, y: number, rng: Rng) {
  const cols = ['#5e6a2c', '#727f36', '#8b9440'];
  const n = rng.int(3, 6);
  for (let i = 0; i < n; i++) {
    const bx = x + rng.int(-4, 4), hgt = rng.int(2, 5);
    for (let j = 0; j < hgt; j++) r.set(bx + (j > 2 ? rng.int(-1, 1) : 0), y - j, cols[Math.min(2, j >> 1)]);
  }
}

// ---------- Casa de la Veta ----------

export interface HouseSpec {
  w: number;            // casillas de ancho
  doorCol: number;      // casilla de la puerta (relativa)
  windows: number[];    // casillas con ventana (relativas)
  seed: number;
  chimney?: number | null;  // casilla de la chimenea
  rust?: { col: number; w: number }[];
  lit?: boolean;
}

const SLATE = ['#5b5450', '#625b56', '#6a635d', '#554e4a', '#71695f'];

export function paintSlateRoof(r: Raster, x0: number, y0: number, w: number, h: number, seed: number) {
  const rowH = 10;
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / rowH), ly = y % rowH;
    const off = (row * 9) % 17;
    let col = 0, acc = -off;
    // anchos variables de loseta por fila (14..20 px)
    const widths: number[] = [];
    while (acc < w) { const sw = 14 + Math.floor(noise2(col, row, seed + 1) * 7); widths.push(sw); acc += sw; col++; }
    acc = -off; col = 0;
    for (let x = 0; x < w; x++) {
      while (acc + widths[col] <= x) { acc += widths[col]; col++; }
      const lx = x - acc;
      const k = noise2(col, row, seed);
      let c = k < 0.25 ? SLATE[3] : k < 0.6 ? SLATE[0] : k < 0.88 ? SLATE[1] : SLATE[2];
      if (ly === rowH - 1 || lx === 0) c = '#2a2526';
      else if (ly === rowH - 2) c = '#47403d';
      else if (ly === 0) c = shade(c, 0.22);
      else if (ly === 1) c = shade(c, 0.08);
      else if (lx === 1) c = shade(c, 0.1);
      else if (noise2(x, y, seed + 3) > 0.93) c = shade(c, -0.1);
      // musgo o desconchado ocasional
      if (noise2(x >> 1, y >> 1, seed + 4) > 0.992) c = '#5d6236';
      r.set(x0 + x, y0 + y, c);
    }
  }
  // borde superior y laterales
  r.hline(x0, y0, w, '#8a8178');
  r.frame(x0 - 1, y0 - 1, w + 2, h + 2, OUT);
  r.frame(x0 - 2, y0 - 2, w + 4, h + 4, OUT);
  // alero: moldura clara y sombra
  r.hline(x0, y0 + h - 4, w, '#7e766d');
  r.hline(x0, y0 + h - 3, w, '#6a625a');
  r.hline(x0, y0 + h - 2, w, '#3a3331');
  r.hline(x0, y0 + h - 1, w, OUT);
}

export function paintRust(r: Raster, x0: number, y0: number, w: number, h: number, seed: number) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const st = x % 4;
    let c = st === 0 ? '#5a2f20' : st === 1 ? '#a4603c' : st === 2 ? '#8e4f33' : '#7a4229';
    if (noise2(x, y, seed) > 0.9) c = '#bb7a4e';
    if (noise2(x >> 1, y >> 1, seed + 1) > 0.93) c = '#4a2a1e';
    r.set(x0 + x, y0 + y, c);
  }
  r.hline(x0, y0, w, '#c48a5e');
  r.frame(x0 - 1, y0 - 1, w + 2, h + 2, '#2a1a15');
}

const STONE = ['#7f766b', '#887e72', '#766d63', '#8f857a', '#6e665d'];

export function paintStoneWall(r: Raster, x0: number, y0: number, w: number, h: number, seed: number) {
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / 8), ly = y % 8;
    const off = (row % 2) * 9;
    for (let x = 0; x < w; x++) {
      const bw = 18;
      const col = Math.floor((x + off) / bw), lx = (x + off) % bw;
      const k = noise2(col, row, seed);
      let c = STONE[Math.floor(k * STONE.length)];
      if (ly === 7 || lx === 0) c = '#3c3532';
      else if (ly === 0) c = shade(c, 0.14);
      else if (ly === 6) c = shade(c, -0.12);
      else if (lx === bw - 1) c = shade(c, -0.1);
      else if (noise2(x, y, seed + 2) > 0.94) c = shade(c, -0.08);
      r.set(x0 + x, y0 + y, c);
    }
  }
  // hollín en la base
  for (let y = h - 8; y < h; y++) for (let x = 0; x < w; x++) if (noise2(x, y, seed + 5) < (y - (h - 8)) / 10) r.set(x0 + x, y0 + y, '#4a433f');
  // sombra del alero
  r.tint(x0, y0, w, 4, '#000000', 0.55);
  r.tint(x0, y0 + 4, w, 4, '#000000', 0.25);
}

export function paintPost(r: Raster, x: number, y: number, h: number) {
  r.rect(x, y, 6, h, '#46352a');
  r.vline(x + 1, y, h, '#5e4836');
  r.vline(x + 4, y, h, '#33271f');
  r.frame(x - 1, y, 8, h, OUT);
}

export function paintWindow(r: Raster, x: number, y: number, lit = true) {
  // 24x22 con marco de madera, cruz y alféizar
  r.rect(x - 1, y - 1, 26, 24, OUT);
  r.rect(x, y, 24, 22, '#3b2a20');
  const g1 = lit ? '#f4c45e' : '#3e4958', g2 = lit ? '#e39d3f' : '#323b48', g3 = lit ? '#ffe39a' : '#56657a';
  for (const [px, py] of [[3, 3], [13, 3], [3, 12], [13, 12]]) {
    r.rect(x + px, y + py, 8, 7, g1);
    r.hline(x + px, y + py + 6, 8, g2);
    r.vline(x + px + 7, y + py, 7, g2);
    r.set(x + px + 1, y + py + 1, g3); r.set(x + px + 2, y + py + 1, g3); r.set(x + px + 1, y + py + 2, g3);
  }
  r.hline(x + 1, y + 1, 22, '#5a4232');
  // alféizar
  r.rect(x - 3, y + 22, 30, 3, '#9a8f82');
  r.hline(x - 3, y + 22, 30, '#b3a899');
  r.hline(x - 3, y + 25, 30, '#3a3331');
}

export function paintDoor(r: Raster, x: number, y: number, seed: number) {
  // hueco 30x74 (A1 = 64 px): marco 3 px, cuatro tablas, pomo dorado
  const H = 74;
  r.rect(x - 4, y - 4, 38, H + 4, OUT);
  r.rect(x - 3, y - 3, 36, H + 3, '#2e221b');
  const boards = ['#4e3a2d', '#574234', '#4a372b', '#53402f'];
  for (let b = 0; b < 4; b++) {
    const bx = x + b * 7 + (b > 1 ? 2 : 0);
    const bw = b === 3 ? 30 - (bx - x) : 7;
    for (let j = 0; j < H; j++) for (let i = 0; i < bw; i++) {
      let c = boards[b];
      if (i === 0) c = '#2e221b';
      else if (i === 1) c = shade(c, 0.1);
      else if (noise2(bx + i, (y + j) >> 2, seed) > 0.85) c = shade(c, -0.12);
      r.set(bx + i, y + j, c);
    }
  }
  r.hline(x, y, 30, '#6a5241');
  // pomo
  r.rect(x + 23, y + 38, 3, 3, '#c99b45'); r.set(x + 23, y + 38, '#f0cf7a'); r.set(x + 25, y + 40, '#7a5a24');
  // umbral de piedra
  r.rect(x - 6, y + H, 42, 4, '#6f675f');
  r.hline(x - 6, y + H, 42, '#8c8378');
  r.hline(x - 6, y + H + 4, 42, OUT);
}

export function paintChimney(r: Raster, x: number, y: number) {
  // 22 de ancho; la base se funde con el tejado
  r.rect(x - 1, y - 1, 24, 30, OUT);
  for (let j = 0; j < 28; j++) for (let i = 0; i < 22; i++) {
    const row = Math.floor(j / 6), off = (row % 2) * 5;
    const lx = (i + off) % 10, ly = j % 6;
    let c = noise2(Math.floor((i + off) / 10), row, 51) > 0.5 ? '#7c736a' : '#857b70';
    if (lx === 0 || ly === 5) c = '#3c3532';
    else if (ly === 0) c = shade(c, 0.12);
    r.set(x + i, y + j, c);
  }
  r.rect(x - 2, y - 3, 26, 6, '#a39a8d'); r.frame(x - 3, y - 4, 28, 8, OUT);
  r.rect(x + 3, y - 2, 16, 3, '#1a1516');
}

export interface BuiltHouse { r: Raster; dy: number; doorX: number; }

/**
 * Casa con tejado de 2 casillas y fachada de 2 casillas (80 px).
 * Devuelve el raster y su desplazamiento vertical (por la chimenea).
 */
export function buildVetaHouse(spec: HouseSpec): BuiltHouse {
  // Huella de 4 casillas de alto: tejado 70 px + fachada 90 px (dintel de piedra sobre la puerta).
  const top = spec.chimney != null ? 18 : 4;
  const W = spec.w * TILE, roofH = 70, facH = 90;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  paintStoneWall(r, 6, wallY, W - 12, facH, spec.seed);
  paintPost(r, 3, wallY, facH);
  paintPost(r, W - 9, wallY, facH);
  for (const c of spec.windows) paintWindow(r, c * TILE + 8, wallY + 30, spec.lit ?? true);
  const doorX = spec.doorCol * TILE + 5;
  paintDoor(r, doorX, wallY + facH - 78, spec.seed);
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, spec.seed);
  for (const p of spec.rust ?? []) paintRust(r, p.col * TILE + 6, top + 12, p.w * TILE - 12, 40, spec.seed + p.col);
  if (spec.chimney != null) paintChimney(r, spec.chimney * TILE + 9, top - 12);
  return { r, dy: -top, doorX };
}

/** Barril de madera con flejes (prop de MAPA-12). 26x32. */
export function barrel(): Raster {
  const r = new Raster(26, 32);
  for (let y = 0; y < 30; y++) {
    const bulge = Math.round(Math.sin((y / 29) * Math.PI) * 2);
    const x0 = 3 - bulge, x1 = 23 + bulge;
    for (let x = x0; x < x1; x++) {
      const st = (x - x0) % 5;
      let c = st === 0 ? '#4a3021' : st === 1 ? '#8a5a35' : st === 2 ? '#7b4f2f' : '#6d4529';
      if (x - x0 < 3) c = shade(c, 0.12);
      if (x1 - x < 4) c = shade(c, -0.2);
      r.set(x, y + 1, c);
    }
    r.set(x0 - 1, y + 1, OUT); r.set(x1, y + 1, OUT);
  }
  for (const fy of [6, 23]) { for (let x = 1; x < 25; x++) if (r.alpha(x, fy)) { r.set(x, fy, '#3a3436'); r.set(x, fy + 1, '#6a6468'); } }
  r.rect(4, 0, 18, 4, '#5e3f27'); r.hline(4, 0, 18, OUT); r.hline(5, 1, 16, '#7d5636');
  r.hline(3, 31, 20, OUT);
  return r;
}
