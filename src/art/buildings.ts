// Edificios con cámara intermedia: tejado visto desde arriba + fachada baja de 2 casillas.
// Cada casa se genera con su propia variación (ventanas, óxido, chimenea, material),
// así no hay fachadas clonadas. La puerta mide 12x26 px: el hueco queda por encima del A1 (22 px).

import { Raster, noise2, shade, hex } from './raster';
import { Rng } from '../core/rng';
import { T } from './terrain';

const OUT = '#1c181a';

export type RoofStyle = 'pizarra' | 'chapa' | 'teja' | 'verde';
export type WallStyle = 'piedra' | 'tablas' | 'ladrillo' | 'revoco' | 'sillar';

export interface BuildingSpec {
  w: number;              // ancho en casillas
  roof: number;           // filas de tejado
  facade: number;         // filas de fachada (2 normal, 3 edificios públicos)
  roofStyle: RoofStyle;
  wallStyle: WallStyle;
  doors: number[];        // columnas (en casillas) con puerta
  seed: number;
  chimney?: boolean;
  lit?: boolean;          // ventanas encendidas
  sign?: 'pan' | 'cruz' | 'carbon' | 'saco' | 'tren' | 'martillo' | null;
  awning?: string | null; // color del toldo
  openDoor?: boolean;
  rustPatches?: number;
  boarded?: boolean;      // ventanas tapiadas (estado visible)
  flowers?: boolean;
}

export interface BuiltImage { r: Raster; dx: number; dy: number; }

const ROOF_PAL: Record<RoofStyle, string[]> = {
  pizarra: ['#4b4852', '#56535e', '#625e69', '#3a3740', '#2c2a31'],
  chapa: ['#5d5a5c', '#6c6869', '#7a7576', '#47444a', '#353236'],
  teja: ['#8a4a35', '#9a573e', '#a8654a', '#6e3a2a', '#552c20'],
  verde: ['#3e6058', '#4a6f66', '#577d73', '#33504a', '#263c37'],
};

function paintRoof(r: Raster, x0: number, y0: number, w: number, h: number, spec: BuildingSpec, rng: Rng) {
  const pal = ROOF_PAL[spec.roofStyle];
  const ridge = Math.floor(h * 0.38);
  // base
  r.rect(x0, y0, w, h, pal[1]);
  if (spec.roofStyle === 'chapa') {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const stripe = x % 3;
      let c = stripe === 0 ? pal[3] : stripe === 1 ? pal[2] : pal[1];
      if (y < ridge) c = shade(c, 0.07);
      if (noise2(x, y, spec.seed) > 0.985) c = '#8a5a3a';
      r.set(x0 + x, y0 + y, c);
    }
    for (let x = 0; x < w; x += 12) r.vline(x0 + x, y0, h, pal[4]);
  } else {
    const sh = spec.roofStyle === 'teja' ? 4 : 5;
    const sw = spec.roofStyle === 'teja' ? 5 : 6;
    for (let y = 0; y < h; y++) {
      const back = y < ridge;
      const row = Math.floor((back ? y : y - ridge) / sh);
      const ly = (back ? y : y - ridge) % sh;
      const off = (row % 2) * Math.floor(sw / 2);
      for (let x = 0; x < w; x++) {
        const col = Math.floor((x + off) / sw), lx = (x + off) % sw;
        const k = noise2(col, row + (back ? 50 : 0), spec.seed);
        let c = k < 0.3 ? pal[0] : k < 0.75 ? pal[1] : pal[2];
        if (back) c = shade(c, 0.06);
        if (ly === sh - 1) c = pal[4];
        else if (ly === sh - 2) c = shade(c, -0.12);
        else if (ly === 0) c = shade(c, 0.1);
        if (lx === 0 && ly < sh - 1) c = pal[3];
        if (spec.roofStyle === 'teja' && (lx === 1 || lx === 3) && ly < 2) c = shade(c, 0.15);
        r.set(x0 + x, y0 + y, c);
      }
    }
  }
  // cumbrera
  r.hline(x0, y0 + ridge - 1, w, shade(pal[2], 0.12));
  r.hline(x0, y0 + ridge, w, pal[4]);
  r.hline(x0, y0 + ridge + 1, w, pal[3]);
  // parches de chapa oxidada
  const n = spec.rustPatches ?? 0;
  for (let i = 0; i < n; i++) {
    const pw = rng.int(10, 18), ph = rng.int(9, Math.max(10, h - ridge - 4));
    const px = rng.int(4, Math.max(5, w - pw - 4)), py = rng.int(ridge + 2, Math.max(ridge + 3, h - ph - 2));
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const st = x % 3;
      let c = st === 0 ? '#6e3e2a' : st === 1 ? '#a7613f' : '#8c4f34';
      if (noise2(x + px, y + py, 77) > 0.85) c = '#b9774c';
      if (y === 0) c = '#c0835a';
      if (y === ph - 1) c = '#4f2a1c';
      r.set(x0 + px + x, y0 + py + y, c);
    }
    r.frame(x0 + px - 1, y0 + py - 1, pw + 2, ph + 2, '#2b1d18');
  }
  // contorno y alero
  r.frame(x0, y0, w, h, OUT);
  r.hline(x0 + 1, y0 + h - 2, w - 2, shade(pal[3], -0.2));
}

function paintWall(r: Raster, x0: number, y0: number, w: number, h: number, style: WallStyle, seed: number) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = '#777';
    const n = noise2(x, y, seed + 5);
    switch (style) {
      case 'piedra': {
        const row = Math.floor(y / 5), off = (row % 2) * 4;
        const col = Math.floor((x + off) / 8), lx = (x + off) % 8, ly = y % 5;
        const k = noise2(col, row, seed);
        const base = k < 0.33 ? '#6a645d' : k < 0.66 ? '#756e65' : '#5f5a54';
        c = lx === 0 || ly === 4 ? '#3c3835' : ly === 0 ? shade(base, 0.1) : base;
        if (n > 0.96) c = shade(c, -0.15);
        break;
      }
      case 'sillar': {
        const row = Math.floor(y / 8), off = (row % 2) * 8;
        const lx = (x + off) % 16, ly = y % 8;
        const k = noise2(Math.floor((x + off) / 16), row, seed);
        const base = k < 0.5 ? '#8f887c' : '#9a9286';
        c = lx === 0 || ly === 7 ? '#5d5750' : ly === 0 ? shade(base, 0.12) : base;
        if (n > 0.97) c = shade(c, -0.1);
        break;
      }
      case 'tablas': {
        const lx = x % 4;
        const k = noise2(Math.floor(x / 4), Math.floor(y / 11), seed);
        const base = k < 0.33 ? '#5a4a3c' : k < 0.66 ? '#64533f' : '#4f4134';
        c = lx === 3 ? '#2f261f' : lx === 0 ? shade(base, 0.08) : base;
        if (n > 0.95) c = shade(c, -0.12);
        if (y % 11 === 10 && lx !== 3 && noise2(Math.floor(x / 4), Math.floor(y / 11), seed + 1) > 0.6) c = '#2f261f';
        break;
      }
      case 'ladrillo': {
        const row = Math.floor(y / 4), off = (row % 2) * 3;
        const lx = (x + off) % 7, ly = y % 4;
        const k = noise2(Math.floor((x + off) / 7), row, seed);
        const base = k < 0.33 ? '#7a4535' : k < 0.66 ? '#86503d' : '#6d3d30';
        c = lx === 0 || ly === 3 ? '#4a3a34' : base;
        if (n > 0.96) c = shade(c, -0.15);
        break;
      }
      case 'revoco': {
        const b = noise2(x >> 2, y >> 2, seed);
        c = b < 0.5 ? '#b3a68e' : '#bcae95';
        if (n > 0.97) c = '#9d907a';
        if (y > h - 6 && noise2(x, y >> 1, seed + 2) > 0.5) c = '#8f8270'; // hollín en la base
        break;
      }
    }
    r.set(x0 + x, y0 + y, c);
  }
  // sombra del alero sobre la fachada
  r.tint(x0, y0, w, 3, '#000000', 0.45);
  r.tint(x0, y0 + 3, w, 2, '#000000', 0.2);
}

function paintWindow(r: Raster, x: number, y: number, lit: boolean, rng: Rng, boarded = false, w = 10, h = 9) {
  r.rect(x, y, w, h, '#2e2119');
  const glass = lit ? '#f2c25a' : '#3a4656';
  const glass2 = lit ? '#ffe08a' : '#4d5d70';
  r.rect(x + 1, y + 1, w - 2, h - 2, glass);
  r.rect(x + 1, y + 1, Math.floor((w - 2) / 2) - 1, Math.floor((h - 2) / 2), glass2);
  r.vline(x + Math.floor(w / 2), y + 1, h - 2, '#2e2119');
  r.hline(x + 1, y + Math.floor(h / 2), w - 2, '#2e2119');
  r.hline(x - 1, y + h, w + 2, '#7a6a58'); // alféizar
  r.hline(x - 1, y + h + 1, w + 2, '#3a3029');
  if (lit) { r.set(x + 2, y + 2, '#fff6cf'); }
  if (boarded) {
    r.rect(x - 1, y + 2, w + 2, 2, '#6b5237'); r.rect(x - 1, y + 6, w + 2, 2, '#5c452e');
    r.hline(x - 1, y + 4, w + 2, '#2a1f17');
  }
  if (!boarded && rng.chance(0.25)) { // contraventanas
    r.rect(x - 3, y, 2, h, '#4a5a48'); r.rect(x + w + 1, y, 2, h, '#4a5a48');
  }
}

function paintDoor(r: Raster, x: number, y: number, open: boolean, color: string) {
  // y = parte superior del marco; puerta 12x26 con marco de 1 px
  r.rect(x - 1, y - 1, 14, 28, '#2a1d15');
  if (open) {
    r.rect(x, y, 12, 26, '#1a1210');
    for (let j = 0; j < 26; j++) r.hline(x, y + j, 12, j > 18 ? '#5a3a20' : '#22160f');
    r.rect(x + 1, y + 20, 10, 6, '#7a5028'); // luz cálida en el suelo
  } else {
    r.rect(x, y, 12, 26, color);
    for (let i = 0; i < 12; i += 4) r.vline(x + i, y, 26, shade(color, -0.3));
    r.hline(x, y + 1, 12, shade(color, 0.15));
    r.hline(x, y + 12, 12, shade(color, -0.25));
    r.set(x + 9, y + 14, '#d9b45a'); r.set(x + 9, y + 15, '#8a6a2a');
  }
  r.hline(x - 2, y + 26, 16, '#5d5853'); // escalón
  r.hline(x - 2, y + 27, 16, '#3b3734');
}

function paintSign(r: Raster, cx: number, y: number, kind: NonNullable<BuildingSpec['sign']>) {
  r.hline(cx - 6, y - 2, 13, '#2a1d15');
  r.rect(cx - 7, y, 15, 10, '#6b4a2e');
  r.frame(cx - 7, y, 15, 10, '#2a1d15');
  r.hline(cx - 6, y + 1, 13, '#86603c');
  const icon = (pts: string[], pal: Record<string, string>) => r.stamp(pts, cx - 4, y + 2, pal);
  switch (kind) {
    case 'pan': icon(['..aaaaa..', '.abAbAba.', 'aAaAaAaAa', '.aaaaaaa.', '.........'], { a: '#c98a3e', A: '#e7b56a', b: '#8a5a24' }); break;
    case 'cruz': icon(['...rrr...', '...rrr...', '.rrrrrrr.', '...rrr...', '...rrr...', '.........'], { r: '#d34a3f' }); r.rect(cx - 6, y + 1, 13, 8, '#e9e2cf'); icon(['...rrr...', '...rrr...', '.rrrrrrr.', '...rrr...', '...rrr...'], { r: '#c23a35' }); break;
    case 'carbon': icon(['..ccc....', '.cCccc.c.', 'cccCcccCc', '.ccccccc.', '.........'], { c: '#25222a', C: '#5c5866' }); break;
    case 'saco': icon(['...aa....', '..aAAa...', '.aAAAAa..', '.aAAAAa..', '..aaaa...'], { a: '#5a4228', A: '#a7864f' }); break;
    case 'tren': icon(['.aaaaaa..', '.aAAaAa..', '.aaaaaaa.', '.a.a.a.a.', '..o...o..'], { a: '#3a4a5a', A: '#f2c25a', o: '#1c181a' }); break;
    case 'martillo': icon(['.aaaa....', '.aaaab...', '....b....', '....b....', '....b....'], { a: '#7d7a80', b: '#7a5530' }); break;
  }
}

function paintAwning(r: Raster, x: number, y: number, w: number, color: string) {
  for (let i = 0; i < w; i++) {
    const c = Math.floor(i / 6) % 2 ? '#ece3cc' : color;
    r.vline(x + i, y, 7, c);
    r.set(x + i, y + 7, i % 6 < 3 ? shade(c, -0.2) : null);
  }
  r.hline(x, y, w, OUT);
  r.hline(x, y + 1, w, shade(color, 0.3));
  r.tint(x, y + 5, w, 2, '#000000', 0.2);
}

export function buildHouse(spec: BuildingSpec): BuiltImage {
  const rng = new Rng(spec.seed);
  const W = spec.w * T;
  const roofH = spec.roof * T + 2;     // el alero se monta 2 px sobre la fachada
  const facH = spec.facade * T;
  const top = 10;                       // espacio para chimenea
  const r = new Raster(W, top + spec.roof * T + facH);
  const wallY = top + spec.roof * T;
  paintWall(r, 0, wallY, W, facH, spec.wallStyle, spec.seed);
  // zócalo
  r.hline(0, wallY + facH - 2, W, '#2c2828'); r.hline(0, wallY + facH - 1, W, '#1e1b1c');
  // ventanas entre puertas
  const doorPx = spec.doors.map((c) => c * T + 2);
  const winY = wallY + (spec.facade === 3 ? 14 : 8);
  const slots: number[] = [];
  for (let x = 4; x + 10 <= W - 4; x += 14) slots.push(x);
  const free = slots.filter((x) => doorPx.every((d) => x + 10 < d - 3 || x > d + 14));
  const nWin = Math.max(1, Math.min(free.length, rng.int(1, Math.max(1, free.length))));
  const chosen = rng.sample(free, nWin);
  if (spec.facade === 3) {
    for (const x of free) { paintWindow(r, x, winY, spec.lit ?? true, rng, spec.boarded, 10, 12); }
  } else {
    for (const x of chosen) paintWindow(r, x, winY, (spec.lit ?? true) && rng.chance(0.85), rng, spec.boarded);
  }
  const doorColors = ['#5a3b26', '#4b3a2c', '#3d4a3d', '#5c3030', '#3d4656'];
  for (const d of doorPx) {
    paintDoor(r, d, wallY + facH - 28, !!spec.openDoor, rng.pick(doorColors));
    if (spec.sign) paintSign(r, d + 6 + (d + 30 < W ? 16 : -18), wallY + 6, spec.sign);
  }
  if (spec.awning) paintAwning(r, 2, wallY + 2, W - 4, spec.awning);
  if (spec.flowers) {
    for (const x of chosen) { r.rect(x - 1, winY + 11, 12, 3, '#5a3b26'); for (let i = 0; i < 10; i += 2) r.set(x + i, winY + 10, rng.pick(['#d9a0a0', '#e9d36a', '#c0d080'])); }
  }
  // tejado
  paintRoof(r, 0, top, W, roofH, spec, rng);
  // chimenea
  if (spec.chimney) {
    const cx = rng.int(6, W - 16);
    r.rect(cx, top - 8, 9, 14, '#6e665e');
    for (let j = 0; j < 14; j += 4) r.hline(cx, top - 8 + j, 9, '#4e4842');
    r.frame(cx, top - 8, 9, 14, OUT);
    r.rect(cx + 1, top - 8, 7, 2, '#2a2626');
  }
  return { r, dx: 0, dy: -top };
}

// ---------- Edificios singulares ----------

/** Ayuntamiento del 12: sillería, columnas, frontón con el emblema, escalinata y estandartes. */
export function buildTownHall(seed: number, open: boolean): BuiltImage {
  const w = 12, roofRows = 3, fac = 3;
  const W = w * T;
  const top = 26;
  const r = new Raster(W, top + roofRows * T + fac * T);
  const rng = new Rng(seed);
  const wallY = top + roofRows * T;
  const facH = fac * T;
  paintWall(r, 0, wallY, W, facH, 'sillar', seed);
  // columnas
  for (const cx of [W / 2 - 34, W / 2 - 20, W / 2 + 14, W / 2 + 28]) {
    r.rect(cx, wallY + 4, 6, facH - 8, '#a49c8f'); r.vline(cx, wallY + 4, facH - 8, '#c2b9aa'); r.vline(cx + 5, wallY + 4, facH - 8, '#6f685e');
    r.rect(cx - 1, wallY + 3, 8, 2, '#c2b9aa'); r.rect(cx - 1, wallY + facH - 5, 8, 2, '#6f685e');
  }
  // ventanas laterales
  for (const x of [8, 26, W - 36, W - 18]) paintWindow(r, x, wallY + 10, true, rng, false, 10, 14);
  // puerta doble
  const dx = W / 2 - 12;
  r.rect(dx - 2, wallY + facH - 36, 28, 36, '#3a2a1e');
  r.rect(dx, wallY + facH - 34, 24, 34, open ? '#1a1210' : '#5a3b26');
  if (!open) { r.vline(dx + 12, wallY + facH - 34, 34, '#2a1d15'); for (let i = 0; i < 24; i += 4) r.vline(dx + i, wallY + facH - 34, 34, '#4a3020'); r.set(dx + 10, wallY + facH - 16, '#d9b45a'); r.set(dx + 14, wallY + facH - 16, '#d9b45a'); }
  else { for (let j = 0; j < 34; j++) r.hline(dx, wallY + facH - 34 + j, 24, j > 22 ? '#6a4524' : '#22160f'); }
  // arco
  for (let i = 0; i < 28; i++) { const yy = Math.round(Math.sqrt(Math.max(0, 196 - (i - 14) ** 2)) / 3); r.set(dx - 2 + i, wallY + facH - 37 - yy, '#c2b9aa'); }
  // estandartes rojos con emblema de carbón
  for (const bx of [W / 2 - 50, W / 2 + 42]) {
    r.rect(bx, wallY + 2, 9, 26, '#7a2a24'); r.frame(bx, wallY + 2, 9, 26, OUT);
    r.vline(bx + 1, wallY + 3, 24, '#9a3a30');
    r.stamp(['..c..', '.cCc.', 'ccccc', '.ccc.'], bx + 2, wallY + 10, { c: '#d9b45a', C: '#fff0b0' });
    r.set(bx + 2, wallY + 28, '#7a2a24'); r.set(bx + 6, wallY + 28, '#7a2a24');
  }
  // tejado
  paintRoof(r, 0, top, W, roofRows * T + 2, { w, roof: roofRows, facade: fac, roofStyle: 'pizarra', wallStyle: 'sillar', doors: [], seed }, rng);
  // frontón triangular con emblema
  const px = W / 2;
  for (let j = 0; j < 22; j++) {
    const half = Math.round((22 - j) * 1.9);
    r.hline(px - half, top + roofRows * T - 22 + j + 2, half * 2, j === 0 ? '#c2b9aa' : '#a49c8f');
    r.set(px - half, top + roofRows * T - 22 + j + 2, OUT); r.set(px + half - 1, top + roofRows * T - 22 + j + 2, OUT);
  }
  r.hline(px - 42, top + roofRows * T + 1, 84, OUT);
  r.stamp(['...ccc...', '..cCcCc..', '.ccccccc.', 'cccCcccCc', '.ccccccc.', '..yyyyy..'], px - 4, top + roofRows * T - 12, { c: '#2b2830', C: '#6a6672', y: '#d9b45a' });
  // torre del reloj
  r.rect(px - 12, top - 22, 24, 26, '#8f887c'); r.frame(px - 12, top - 22, 24, 26, OUT);
  r.rect(px - 14, top - 26, 28, 5, '#4b4852'); r.frame(px - 14, top - 26, 28, 5, OUT);
  r.rect(px - 5, top - 16, 10, 10, '#e8e0c8'); r.frame(px - 5, top - 16, 10, 10, OUT);
  r.vline(px, top - 14, 4, OUT); r.hline(px, top - 11, 3, OUT);
  // banderas
  for (const fx of [14, W - 16]) {
    r.vline(fx, top - 18, 22, '#3a3036');
    r.rect(fx + 1, top - 18, 9, 6, '#a33a2a'); r.hline(fx + 1, top - 13, 9, '#7a2a24');
  }
  return { r, dx: 0, dy: -top };
}

/** Bocamina: ladera de escoria con marco de vigas y farolillos. */
export function buildMineEntrance(blocked: boolean): BuiltImage {
  const W = 6 * T, H = 5 * T;
  const r = new Raster(W, H);
  // ladera
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = W / 2, d = ((x - cx) / (W / 2)) ** 2 + ((y - H) / H) ** 2;
    if (d > 1.02) continue;
    const n = noise2(x >> 1, y >> 1, 61);
    let c = n < 0.3 ? '#2a272b' : n < 0.7 ? '#332f34' : '#3d383f';
    if (noise2(x, y, 62) > 0.93) c = '#57525c';
    if (d > 0.94) c = '#1c181a';
    r.set(x, y, c);
  }
  // boca
  const mx = W / 2 - 14, my = H - 34;
  r.rect(mx, my, 28, 34, '#0d0b0c');
  for (let j = 0; j < 6; j++) r.hline(mx + 2, my + 28 + j, 24, j % 2 ? '#1a1416' : '#141012');
  // vigas
  r.rect(mx - 4, my - 4, 36, 5, '#5e4330'); r.frame(mx - 4, my - 4, 36, 5, OUT); r.hline(mx - 3, my - 3, 34, '#7a5838');
  r.rect(mx - 4, my, 5, 34, '#5e4330'); r.frame(mx - 4, my, 5, 34, OUT);
  r.rect(mx + 27, my, 5, 34, '#5e4330'); r.frame(mx + 27, my, 5, 34, OUT);
  // farolillos
  for (const lx of [mx - 7, mx + 32]) { r.rect(lx, my + 4, 4, 5, '#ffd27a'); r.frame(lx - 1, my + 3, 6, 7, OUT); r.set(lx + 1, my + 5, '#fff3c4'); }
  if (blocked) {
    for (let k = 0; k < 4; k++) { r.rect(mx - 2, my + 6 + k * 7, 32, 3, k % 2 ? '#8a6a3a' : '#a7864f'); r.hline(mx - 2, my + 8 + k * 7, 32, '#4a3520'); }
    r.rect(mx + 6, my + 12, 16, 9, '#e9d36a'); r.frame(mx + 6, my + 12, 16, 9, OUT);
    r.stamp(['..o..', '..o..', '..o..', '.....', '..o..'], mx + 11, my + 14, { o: '#1c181a' });
  }
  return { r, dx: 0, dy: 0 };
}

/** Cobertizo abierto (estación de carbón): tejado sobre postes. */
export function buildShed(w: number, seed: number): BuiltImage {
  const W = w * T, top = 6;
  const r = new Raster(W, top + 2 * T + 2 * T);
  const rng = new Rng(seed);
  const roofY = top;
  // interior en sombra
  r.rect(0, roofY + 2 * T, W, 2 * T, '#1d1a1c');
  for (let x = 0; x < W; x++) for (let y = 0; y < 2 * T; y++) if (noise2(x, y, seed) > 0.9) r.set(x, roofY + 2 * T + y, '#2a262b');
  // postes
  for (let px = 2; px < W; px += 3 * T) { r.rect(px, roofY + 2 * T, 4, 2 * T, '#5e4330'); r.frame(px, roofY + 2 * T, 4, 2 * T, OUT); r.vline(px + 1, roofY + 2 * T, 2 * T, '#7a5838'); }
  r.rect(W - 6, roofY + 2 * T, 4, 2 * T, '#5e4330'); r.frame(W - 6, roofY + 2 * T, 4, 2 * T, OUT);
  paintRoof(r, 0, roofY, W, 2 * T + 4, { w, roof: 2, facade: 2, roofStyle: 'chapa', wallStyle: 'tablas', doors: [], seed, rustPatches: 2 }, rng);
  paintSign(r, W / 2, roofY + 2 * T + 6, 'carbon');
  return { r, dx: 0, dy: -top };
}

/** Andén con marquesina para la estación de tren. */
export function buildPlatformRoof(w: number, seed: number): BuiltImage {
  const W = w * T, top = 4;
  const r = new Raster(W, top + T + 2 * T);
  const rng = new Rng(seed);
  for (let px = 6; px < W; px += 4 * T) { r.rect(px, top + T + 2, 3, 2 * T - 2, '#3a3036'); r.vline(px, top + T + 2, 2 * T - 2, '#5a5060'); }
  paintRoof(r, 0, top, W, T + 6, { w, roof: 1, facade: 2, roofStyle: 'verde', wallStyle: 'tablas', doors: [], seed }, rng);
  // farol colgante
  for (let px = 2 * T; px < W; px += 4 * T) { r.vline(px, top + T + 6, 4, OUT); r.rect(px - 2, top + T + 10, 5, 5, '#ffd27a'); r.frame(px - 3, top + T + 9, 7, 7, OUT); }
  return { r, dx: 0, dy: -top };
}

export function colorOf(c: string) { return hex(c); }
