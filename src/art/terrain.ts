// Suelos pintados por píxel con ruido determinista. Los bordes entre suelos
// "blandos" (tierra, hierba, carbón) se difuminan con tramado; los "duros"
// (empedrado, losas, tablas) mantienen el borde de la cuadrícula.

import { Raster, noise2, shade, mix } from './raster';

export const T = 16;

export enum Ter {
  Void = 0, Coal, Dirt, Cobble, Flag, Grass, Meadow, Planks, StoneFloor, Boardwalk, Forest, Water, Sand, Slag, Ash, Tile,
}

const SOFT = new Set([Ter.Coal, Ter.Dirt, Ter.Grass, Ter.Meadow, Ter.Forest, Ter.Sand, Ter.Slag, Ter.Ash]);
// Prioridad: quién "invade" a quién en el tramado del borde
const PRIO: Partial<Record<Ter, number>> = { [Ter.Coal]: 1, [Ter.Slag]: 2, [Ter.Dirt]: 3, [Ter.Ash]: 3, [Ter.Sand]: 3, [Ter.Forest]: 4, [Ter.Grass]: 5, [Ter.Meadow]: 6 };

function pick3(n: number, a: string, b: string, c: string) { return n < 0.33 ? a : n < 0.66 ? b : c; }
function blob(x: number, y: number, s: number, seed: number) {
  // ruido de baja frecuencia (interpolado) para manchas
  const gx = Math.floor(x / s), gy = Math.floor(y / s);
  const fx = x / s - gx, fy = y / s - gy;
  const a = noise2(gx, gy, seed), b = noise2(gx + 1, gy, seed), c = noise2(gx, gy + 1, seed), d = noise2(gx + 1, gy + 1, seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function terrainColor(t: Ter, x: number, y: number): string | null {
  const n = noise2(x, y, 7);
  switch (t) {
    case Ter.Void: return '#0d0b0c';
    case Ter.Coal: {
      const b = blob(x, y, 9, 3);
      let c = b < 0.35 ? '#29262a' : b < 0.7 ? '#2f2b30' : '#353037';
      if (n > 0.975) c = '#4a4450';
      else if (n > 0.955) c = '#3e3942';
      else if (n < 0.03) c = '#1f1c20';
      // trozos de carbón brillantes
      if (noise2(x >> 1, y >> 1, 11) > 0.992) c = '#5a5662';
      return c;
    }
    case Ter.Slag: {
      const b = blob(x, y, 5, 4);
      let c = b < 0.4 ? '#232024' : b < 0.75 ? '#2a272c' : '#312d33';
      if (n > 0.93) c = '#47424b';
      return c;
    }
    case Ter.Ash: {
      const b = blob(x, y, 7, 14);
      let c = b < 0.4 ? '#3c3734' : b < 0.75 ? '#433d39' : '#4a433e';
      if (n > 0.96) c = '#5a524b';
      return c;
    }
    case Ter.Dirt: {
      const b = blob(x, y, 8, 5);
      let c = b < 0.35 ? '#463c35' : b < 0.7 ? '#4d433a' : '#544840';
      if (n > 0.97) c = '#6a5d50'; else if (n < 0.03) c = '#3a312b';
      return c;
    }
    case Ter.Sand: {
      const b = blob(x, y, 8, 15);
      let c = b < 0.4 ? '#9c855f' : b < 0.75 ? '#a68f68' : '#b09a72';
      if (n > 0.96) c = '#c2ad84'; else if (n < 0.04) c = '#857050';
      return c;
    }
    case Ter.Grass: case Ter.Meadow: case Ter.Forest: {
      const pal = t === Ter.Grass ? ['#46512a', '#4e5a2e', '#566332', '#6a763a', '#3b4524']
        : t === Ter.Meadow ? ['#56702f', '#5f7b34', '#68863a', '#82a047', '#4a6129']
        : ['#323d22', '#384526', '#3f4c2a', '#4f5d32', '#2a331c'];
      const b = blob(x, y, 7, t);
      let c = b < 0.33 ? pal[0] : b < 0.66 ? pal[1] : pal[2];
      // briznas: trazos verticales de 2 px
      const bl = noise2(x, y >> 1, 21 + t);
      if (bl > 0.94) c = pal[3];
      else if (bl < 0.05) c = pal[4];
      if (t === Ter.Meadow) {
        const f = noise2(x >> 1, y >> 1, 33);
        if (f > 0.993) c = '#efe3a8'; else if (f > 0.988) c = '#e0b8b0'; else if (f > 0.984) c = '#e9d36a';
      }
      if (t === Ter.Forest && noise2(x >> 1, y >> 1, 34) > 0.985) c = '#6b5232';
      return c;
    }
    case Ter.Cobble: {
      // adoquines escalonados 6x5
      const row = Math.floor(y / 5);
      const off = (row % 2) * 3;
      const col = Math.floor((x + off) / 6);
      const lx = (x + off) % 6, ly = y % 5;
      if (lx === 0 || ly === 0) return '#2f2c2e';
      const k = noise2(col, row, 41);
      const base = pick3(k, '#5a5659', '#625e60', '#6b6668');
      if (ly === 1 && lx < 5) return shade(base, 0.12);
      if (ly === 4 || lx === 5) return shade(base, -0.14);
      return n > 0.92 ? shade(base, -0.06) : base;
    }
    case Ter.Flag: {
      const row = Math.floor(y / 8);
      const off = (row % 2) * 4;
      const col = Math.floor((x + off) / 8);
      const lx = (x + off) % 8, ly = y % 8;
      if (lx === 0 || ly === 0) return '#4a4642';
      const k = noise2(col, row, 43);
      const base = pick3(k, '#77716a', '#807a72', '#6f6a64');
      if (ly === 1) return shade(base, 0.1);
      if (ly === 7 || lx === 7) return shade(base, -0.12);
      if (noise2(x, y, 44) > 0.985) return shade(base, -0.25); // grietas
      return base;
    }
    case Ter.Tile: {
      const lx = x % 8, ly = y % 8;
      if (lx === 0 || ly === 0) return '#5a514a';
      const chk = ((x >> 3) + (y >> 3)) % 2;
      return chk ? '#a99b85' : '#958871';
    }
    case Ter.Planks: case Ter.Boardwalk: {
      const pal = t === Ter.Planks ? ['#6a4a33', '#74533a', '#7d5b3f'] : ['#6e5c48', '#7a6750', '#857158'];
      const row = Math.floor(y / 4);
      const ly = y % 4;
      const seg = Math.floor((x + (row * 7) % 16) / 16);
      const lx = (x + (row * 7) % 16) % 16;
      if (ly === 3) return t === Ter.Planks ? '#47301f' : '#4f4234';
      if (lx === 0) return t === Ter.Planks ? '#523826' : '#5a4b3a';
      const base = pick3(noise2(seg, row, 45), pal[0], pal[1], pal[2]);
      if (ly === 0) return shade(base, 0.08);
      if ((lx === 2 || lx === 13) && ly === 1) return '#3b2a1d';
      return n > 0.95 ? shade(base, -0.08) : base;
    }
    case Ter.StoneFloor: {
      const row = Math.floor(y / 8);
      const off = (row % 2) * 5;
      const col = Math.floor((x + off) / 10);
      const lx = (x + off) % 10, ly = y % 8;
      if (lx === 0 || ly === 0) return '#2e2a2a';
      const base = pick3(noise2(col, row, 46), '#4e4946', '#55504c', '#5c5652');
      if (ly === 1) return shade(base, 0.08);
      return n > 0.95 ? shade(base, -0.1) : base;
    }
    case Ter.Water: {
      const b = blob(x, y, 10, 9);
      let c = b < 0.4 ? '#2b5866' : b < 0.75 ? '#306172' : '#376b7b';
      const w = noise2(x >> 2, y, 47);
      if (w > 0.96) c = '#5d97a3';
      else if (w > 0.93) c = '#4a8391';
      return c;
    }
  }
  return null;
}

/** Pinta un mapa de suelos completo. getT(tx,ty) devuelve el suelo de la casilla. */
export function paintGround(w: number, h: number, getT: (tx: number, ty: number) => Ter): Raster {
  const r = new Raster(w * T, h * T);
  for (let y = 0; y < h * T; y++) for (let x = 0; x < w * T; x++) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    let t = getT(tx, ty);
    if (SOFT.has(t)) {
      const jx = x + Math.round((noise2(x, y, 91) - 0.5) * 7 + (blob(x, y, 4, 92) - 0.5) * 4);
      const jy = y + Math.round((noise2(x, y, 93) - 0.5) * 7 + (blob(x, y, 4, 94) - 0.5) * 4);
      const nt = getT(Math.floor(jx / T), Math.floor(jy / T));
      if (nt !== t && SOFT.has(nt) && (PRIO[nt] ?? 0) > (PRIO[t] ?? 0)) t = nt;
    }
    const c = terrainColor(t, x, y);
    if (c) r.set(x, y, c);
  }
  // bordillos: sombra bajo empedrado/losas junto a suelos blandos
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const t = getT(tx, ty);
    const hard = t === Ter.Cobble || t === Ter.Flag || t === Ter.Boardwalk;
    if (!hard) continue;
    const below = getT(tx, ty + 1);
    if (ty + 1 < h && SOFT.has(below)) for (let i = 0; i < T; i++) { r.set(tx * T + i, (ty + 1) * T, '#1e1b1e'); r.set(tx * T + i, (ty + 1) * T + 1, '#00000055'); }
    const above = getT(tx, ty - 1);
    if (ty > 0 && SOFT.has(above)) for (let i = 0; i < T; i++) r.set(tx * T + i, ty * T, '#8a8480');
    const left = getT(tx - 1, ty), right = getT(tx + 1, ty);
    if (tx > 0 && SOFT.has(left)) for (let j = 0; j < T; j++) r.set(tx * T, ty * T + j, '#3a3638');
    if (tx + 1 < w && SOFT.has(right)) for (let j = 0; j < T; j++) r.set(tx * T + T - 1, ty * T + j, '#3a3638');
  }
  return r;
}

/** Vías: traviesas y raíles sobre una casilla (vertical u horizontal). */
export function paintRail(r: Raster, tx: number, ty: number, vertical: boolean) {
  const x0 = tx * T, y0 = ty * T;
  for (let k = 0; k < 4; k++) {
    const o = k * 4 + 1;
    if (vertical) { r.rect(x0 + 2, y0 + o, 12, 2, '#4a3526'); r.hline(x0 + 2, y0 + o, 12, '#5e4432'); }
    else { r.rect(x0 + o, y0 + 2, 2, 12, '#4a3526'); r.vline(x0 + o, y0 + 2, 12, '#5e4432'); }
  }
  if (vertical) {
    for (const rx of [4, 11]) { r.vline(x0 + rx, y0, T, '#8d8a8c'); r.vline(x0 + rx + 1, y0, T, '#55525a'); }
  } else {
    for (const ry of [4, 11]) { r.hline(x0, y0 + ry, T, '#8d8a8c'); r.hline(x0, y0 + ry + 1, T, '#55525a'); }
  }
}

export function terrainSample(t: Ter): Raster {
  const r = new Raster(T * 2, T * 2);
  for (let y = 0; y < T * 2; y++) for (let x = 0; x < T * 2; x++) { const c = terrainColor(t, x + 100, y + 100); if (c) r.set(x, y, c); }
  return r;
}

export { mix };
