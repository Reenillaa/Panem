// Edificios y objetos del Distrito 12 (MAPA-12 y D12-collage) a casilla de 40 px.
// Cada pieza devuelve { r, oy }: se dibuja en (x * TILE, y * TILE + oy), con (x, y) la esquina
// superior izquierda de su huella. La profundidad la marca la última fila de la huella.
import { Raster, noise2, shade } from './raster';
import {
  TILE, OUT, paintSlateRoof, paintStoneWall, paintPost, paintWindow, paintDoor, paintChimney, paintRust, smooth,
} from './d12';

export interface Pieza { r: Raster; oy: number; }

// ---------- utilidades ----------
function planks(r: Raster, x0: number, y0: number, w: number, h: number, seed: number, pal = ['#4e3a2d', '#574234', '#4a372b', '#53402f'], bw = 8) {
  for (let x = 0; x < w; x++) {
    const b = Math.floor(x / bw), lx = x % bw;
    const base = pal[Math.floor(noise2(b, 0, seed) * pal.length)];
    for (let y = 0; y < h; y++) {
      let c = base;
      if (lx === 0) c = '#2b1f18';
      else if (lx === 1) c = shade(base, 0.1);
      else if (noise2(x, (y + b * 7) >> 2, seed + 1) > 0.88) c = shade(base, -0.12);
      r.set(x0 + x, y0 + y, c);
    }
  }
}

function lantern(r: Raster, x: number, y: number) {
  // farolillo colgado 10x14 con luz cálida
  r.rect(x + 4, y, 2, 3, '#2a2224');
  r.rect(x, y + 3, 10, 11, OUT);
  r.rect(x + 1, y + 4, 8, 9, '#f3c25c');
  r.rect(x + 2, y + 5, 3, 4, '#fff0b0');
  r.hline(x + 1, y + 12, 8, '#c98a32');
  r.hline(x - 1, y + 3, 12, '#3a3032');
  for (let j = -8; j < 22; j++) for (let i = -10; i < 20; i++) {
    const d = Math.hypot(i - 5, j - 8);
    if (d < 13 && d > 6 && !r.alpha(x + i, y + j)) continue;
  }
}

function sign(r: Raster, x: number, y: number, w: number, h: number, icon: (r: Raster, cx: number, cy: number) => void) {
  r.rect(x - 1, y - 1, w + 2, h + 2, OUT);
  r.rect(x, y, w, h, '#5a4232');
  r.hline(x, y, w, '#7a5c44'); r.hline(x, y + h - 1, w, '#3a2a20');
  r.rect(x + 2, y + 2, w - 4, h - 4, '#dccaa4');
  r.frame(x + 2, y + 2, w - 4, h - 4, '#a88e66');
  icon(r, x + (w >> 1), y + (h >> 1));
}

export function iconPan(r: Raster, cx: number, cy: number) {
  r.stamp([
    '..oooooo..',
    '.obbbbbbo.',
    'obyybybbbo',
    'obbbbbbbdo',
    '.oddddddo.',
    '..oooooo..',
  ], cx - 5, cy - 3, { o: OUT, b: '#c98a3e', y: '#f0c470', d: '#8e5a2a' });
}
export function iconCruz(r: Raster, cx: number, cy: number) {
  r.rect(cx - 2, cy - 6, 5, 13, '#b03030'); r.rect(cx - 6, cy - 2, 13, 5, '#b03030');
  r.rect(cx - 1, cy - 5, 2, 4, '#d85050');
}
export function iconCarbon(r: Raster, cx: number, cy: number) {
  r.stamp([
    '....ooo.....',
    '..oogggoo...',
    '.ogglgggooo.',
    'oggggglggggo',
    'oooooooooooo',
  ], cx - 6, cy - 2, { o: OUT, g: '#3a3638', l: '#6a6670' });
}

// ---------- panadería ----------
export function panaderia(seed = 7): Pieza {
  const w = 6, top = 18, roofH = 70, facH = 90, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  paintStoneWall(r, 6, wallY, W - 12, facH, seed);
  paintPost(r, 3, wallY, facH); paintPost(r, W - 9, wallY, facH);
  paintDoor(r, TILE + 5, wallY + facH - 78, seed);
  // escaparate con panes (3 casillas)
  const ex = 2 * TILE + 14, ey = wallY + 26, ew = 3 * TILE - 8, eh = 46;
  r.rect(ex - 2, ey - 2, ew + 4, eh + 4, OUT);
  r.rect(ex, ey, ew, eh, '#3b2a20');
  r.rect(ex + 3, ey + 3, ew - 6, eh - 6, '#e8a850');
  for (let j = 0; j < eh - 6; j++) for (let i = 0; i < ew - 6; i++) if (noise2(i, j, seed) > 0.97) r.set(ex + 3 + i, ey + 3 + j, '#f6cc78');
  for (const sy of [ey + 18, ey + 36]) { r.hline(ex + 3, sy, ew - 6, '#5a4030'); r.hline(ex + 3, sy + 1, ew - 6, '#3b2a20'); }
  const pan = (px: number, py: number, big: boolean) => {
    const pw = big ? 14 : 10;
    for (let i = 0; i < pw; i++) for (let j = 0; j < 7; j++) {
      const e = ((i - pw / 2 + 0.5) / (pw / 2)) ** 2 + ((j - 3.5) / 3.5) ** 2;
      if (e <= 1) r.set(px + i, py + j, j < 2 ? '#f0c070' : j > 4 ? '#8e5426' : '#c98a3e');
    }
    r.set(px + 3, py + 2, '#f8e0a0'); r.set(px + pw - 5, py + 2, '#f8e0a0');
  };
  for (let k = 0; k < 6; k++) pan(ex + 6 + k * 18, ey + 10, k % 2 === 0);
  for (let k = 0; k < 7; k++) pan(ex + 4 + k * 16, ey + 28, k % 3 === 1);
  r.rect(ex - 6, ey + eh + 1, ew + 12, 4, '#9a8f82'); r.hline(ex - 6, ey + eh + 1, ew + 12, '#b3a899'); r.hline(ex - 6, ey + eh + 5, ew + 12, '#3a3331');
  // toldo a rayas rojo y crema con borde festoneado
  const ax = ex - 10, ay = wallY + 4, aw = ew + 20, ah = 18;
  for (let j = 0; j < ah + 5; j++) for (let i = 0; i < aw; i++) {
    const stripe = Math.floor(i / 9) % 2 === 0;
    const scallop = j >= ah && (j - ah) > 4 - Math.abs(((i % 9) - 4));
    if (j >= ah && !scallop) continue;
    let c = stripe ? '#a8453a' : '#e8dcc0';
    if (j < 3) c = shade(c, 0.12); else if (j > ah - 4) c = shade(c, -0.15);
    r.set(ax + i, ay + j, c);
  }
  r.hline(ax - 1, ay - 1, aw + 2, OUT); r.vline(ax - 1, ay, ah, OUT); r.vline(ax + aw, ay, ah, OUT);
  r.tint(ex - 2, ay + ah + 4, ew + 4, 6, '#000000', 0.35);
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, seed);
  paintChimney(r, 4 * TILE + 9, top - 12);
  sign(r, TILE - 2, wallY + 4, 44, 16, iconPan);
  return { r, oy: -top };
}

// ---------- clínica ----------
export function clinica(seed = 11): Pieza {
  const w = 5, top = 4, roofH = 70, facH = 90, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  paintStoneWall(r, 6, wallY, W - 12, facH, seed);
  // revoque claro en la parte alta (como en el collage)
  for (let y = 0; y < 22; y++) for (let x = 6; x < W - 6; x++) {
    const n = noise2(x, y, seed + 9);
    r.set(x, wallY + 8 + y, n > 0.92 ? '#a59a8a' : n < 0.06 ? '#8c8273' : '#b3a998');
  }
  r.hline(6, wallY + 30, W - 12, '#6e665d');
  paintPost(r, 3, wallY, facH); paintPost(r, W - 9, wallY, facH);
  paintDoor(r, 2 * TILE + 5, wallY + facH - 78, seed);
  for (const c of [0.5, 3.4]) {
    const wx = Math.round(c * TILE) + 8, wy = wallY + 34;
    paintWindow(r, wx, wy, true);
    // cortinas blancas
    for (let j = 0; j < 18; j++) { r.rect(wx + 3, wy + 3 + j, 4 - (j >> 3), 1, '#efe8da'); r.rect(wx + 18 + (j >> 3), wy + 3 + j, 4 - (j >> 3), 1, '#efe8da'); }
  }
  sign(r, 2 * TILE - 4, wallY + 6, 48, 20, iconCruz);
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, seed);
  return { r, oy: -top };
}

// ---------- Edificio de Justicia (Ayuntamiento) ----------
export function edificioJusticia(seed = 17): Pieza {
  const w = 12, top = 34, roofH = 70, facH = 170, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  // fachada de sillares grandes y claros
  for (let y = 0; y < facH; y++) {
    const row = Math.floor(y / 12), ly = y % 12, off = (row % 2) * 14;
    for (let x = 6; x < W - 6; x++) {
      const col = Math.floor((x + off) / 28), lx = (x + off) % 28;
      const k = noise2(col, row, seed);
      let c = k < 0.3 ? '#8d857b' : k < 0.7 ? '#958d82' : '#9d958a';
      if (ly === 11 || lx === 0) c = '#4e4743';
      else if (ly === 0) c = shade(c, 0.12);
      else if (ly === 10) c = shade(c, -0.1);
      else if (noise2(x, y, seed + 1) > 0.95) c = shade(c, -0.07);
      r.set(x, wallY + y, c);
    }
  }
  r.tint(6, wallY, W - 12, 6, '#000000', 0.5);
  // zócalo oscuro
  for (let y = facH - 14; y < facH; y++) for (let x = 6; x < W - 6; x++) r.set(x, wallY + y, noise2(x, y, 5) > 0.9 ? '#4a4440' : '#57504b');
  r.hline(6, wallY + facH - 15, W - 12, '#a49c90');
  // pilastras
  for (const px of [6, 2 * TILE + 8, 4 * TILE + 4, 8 * TILE - 4, 10 * TILE - 8, W - 22]) {
    for (let y = 0; y < facH - 14; y++) for (let i = 0; i < 16; i++) {
      let c = i < 3 ? '#b6aea2' : i > 12 ? '#6e665e' : '#a39b8f';
      if (y % 24 === 0) c = '#5e5751';
      r.set(px + i, wallY + y, c);
    }
    r.rect(px - 2, wallY + 6, 20, 5, '#b8b0a4'); r.hline(px - 2, wallY + 11, 20, '#4e4743');
  }
  // ventanas altas en dos pisos (frías: oficinas)
  const tallWindow = (x: number, y: number) => {
    r.rect(x - 2, y - 2, 28, 44, OUT);
    r.rect(x, y, 24, 40, '#3a3134');
    for (const [px, py] of [[3, 3], [13, 3], [3, 21], [13, 21]]) {
      r.rect(x + px, y + py, 8, 16, '#4a5a6c'); r.vline(x + px + 7, y + py, 16, '#3a4656'); r.set(x + px + 1, y + py + 1, '#7a8ea2'); r.set(x + px + 1, y + py + 2, '#6a7e92');
    }
    r.rect(x - 4, y + 40, 32, 4, '#b3aa9c'); r.hline(x - 4, y + 44, 32, '#3a3331');
    r.rect(x - 2, y - 7, 28, 5, '#a69e92'); r.hline(x - 2, y - 7, 28, '#c4bcb0');
  };
  for (const cx of [1, 3, 8.4, 10.4]) { tallWindow(Math.round(cx * TILE) + 4, wallY + 22); tallWindow(Math.round(cx * TILE) + 4, wallY + 90); }
  // puerta doble con arco
  const dx = 5 * TILE + 4, dw = 72, dh = 100, dy = wallY + facH - dh - 4;
  for (let j = -18; j < dh; j++) for (let i = -6; i < dw + 6; i++) {
    const inArch = j >= 0 || ((i - dw / 2) / (dw / 2 + 6)) ** 2 + ((j) / 18) ** 2 <= 1;
    if (!inArch) continue;
    const inner = j >= 0 ? (i >= 0 && i < dw) : ((i - dw / 2) / (dw / 2)) ** 2 + (j / 14) ** 2 <= 1;
    r.set(dx + i, dy + j, inner ? '#3b2a20' : '#b8b0a4');
  }
  for (let j = 0; j < dh - 4; j++) for (let i = 2; i < dw - 2; i++) {
    const half = i < dw / 2 ? 0 : 1, li = half ? i - dw / 2 : i;
    let c = (li % 9 === 0) ? '#2b1f18' : (Math.floor(li / 9) % 2 ? '#5a4030' : '#634635');
    if (j % 30 === 0) c = '#2b1f18';
    r.set(dx + i, dy + j + 2, c);
  }
  r.vline(dx + dw / 2, dy, dh, OUT);
  r.rect(dx + dw / 2 - 6, dy + 48, 3, 6, '#c99b45'); r.rect(dx + dw / 2 + 4, dy + 48, 3, 6, '#c99b45');
  // estandartes morados con espiga dorada
  const banner = (x: number, y: number) => {
    const bw = 30, bh = 70;
    r.rect(x - 3, y - 3, bw + 6, 4, '#5e4836'); r.hline(x - 3, y - 3, bw + 6, '#c99b45');
    for (let j = 0; j < bh + 8; j++) for (let i = 0; i < bw; i++) {
      if (j >= bh && Math.abs(i - bw / 2) > (bh + 8 - j) * 2) continue;
      let c = i < 3 ? '#5e3a62' : i > bw - 4 ? '#2f1a33' : '#46284b';
      if (i === 2 || i === bw - 3) c = '#c99b45';
      r.set(x + i, y + j, c);
    }
    // espiga
    const cx = x + bw / 2;
    r.vline(cx, y + 18, 34, '#e0b45a');
    for (let k = 0; k < 6; k++) { const yy = y + 20 + k * 5; r.rect(cx - 5, yy, 4, 3, '#e0b45a'); r.rect(cx + 2, yy, 4, 3, '#e0b45a'); r.set(cx - 5, yy, '#f4d890'); }
    r.frame(x - 1, y - 1, bw + 2, bh + 2, OUT);
  };
  banner(4 * TILE - 34, wallY + 16); banner(8 * TILE + 4, wallY + 16);
  // tejado con frontón central y reloj
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, seed);
  const px0 = 4 * TILE, pw = 4 * TILE, ph = 52;
  for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
    const half = pw / 2, lim = (j / ph) * half;
    if (Math.abs(i - half) > lim + 2) continue;
    const edge = Math.abs(i - half) > lim - 3;
    r.set(px0 + i, top - 16 + j, edge ? '#b8b0a4' : noise2(i, j, seed) > 0.95 ? '#857d72' : '#958d82');
  }
  for (let i = 0; i < pw; i++) { const half = pw / 2, j = Math.round(Math.abs(i - half) / half * ph); r.set(px0 + i, top - 16 + ph - j - 1, OUT); }
  r.hline(px0, top - 16 + ph, pw, OUT);
  const ccx = px0 + pw / 2, ccy = top + 18;
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
    const d = Math.hypot(i, j);
    if (d <= 11) r.set(ccx + i, ccy + j, d > 9.5 ? OUT : d > 8 ? '#c99b45' : '#efe6cf');
  }
  r.vline(ccx, ccy - 6, 7, OUT); r.hline(ccx, ccy, 5, OUT);
  return { r, oy: -top };
}

// ---------- Hob (almacén de carbón abandonado: mercado negro) ----------
export function hob(seed = 23): Pieza {
  const w = 7, top = 4, roofH = 64, facH = 96, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  planks(r, 6, wallY, W - 12, facH, seed, ['#3e3027', '#463629', '#3a2c24', '#4a3a2c'], 9);
  r.tint(6, wallY, W - 12, 5, '#000000', 0.5);
  paintPost(r, 3, wallY, facH); paintPost(r, W - 9, wallY, facH);
  // gran abertura con oscuridad cálida y lona roja
  const ox = 2 * TILE + 12, ow = 3 * TILE - 24, oh = 80, oyy = wallY + facH - oh;
  r.rect(ox - 3, oyy - 3, ow + 6, oh + 3, OUT);
  for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) {
    const glow = Math.max(0, 1 - Math.hypot(i - ow * 0.7, j - oh * 0.45) / 60);
    const n = noise2(i, j, seed);
    r.set(ox + i, oyy + j, glow > 0.5 ? (n > 0.5 ? '#3a2a1c' : '#33251a') : glow > 0.2 ? '#261c15' : '#1a1411');
  }
  // puestos y cajas dentro
  r.rect(ox + 8, oyy + 46, 34, 20, '#5a4030'); r.hline(ox + 8, oyy + 46, 34, '#7a5a40'); r.frame(ox + 7, oyy + 45, 36, 22, OUT);
  for (let k = 0; k < 4; k++) r.rect(ox + 10 + k * 8, oyy + 40, 5, 6, ['#6a7a4a', '#9a6a3a', '#7a4a3a', '#c9b070'][k]);
  lantern(r, ox + ow - 26, oyy + 10);
  // lona
  for (let j = 0; j < 22; j++) for (let i = -8; i < ow + 8; i++) {
    const sc = j > 14 && (j - 14) > 6 - Math.abs((((i + 8) % 14) - 7));
    if (sc) continue;
    let c = j < 3 ? '#a0443a' : j > 11 ? '#5e2620' : '#7e3328';
    if ((i + 8) % 14 === 0) c = '#4e1f1a';
    r.set(ox + i, oyy - 6 + j, c);
  }
  r.hline(ox - 9, oyy - 7, ow + 18, OUT);
  // tejado de chapa oxidada
  paintRust(r, 2, top + 2, W - 4, roofH - 4, seed);
  for (let y = top + 2; y < top + roofH - 2; y += 12) r.hline(2, y, W - 4, '#4a2a1e');
  r.frame(0, top, W, roofH, OUT);
  r.hline(2, top + roofH - 3, W - 4, '#3a2219');
  return { r, oy: -top };
}

// ---------- Estación de Carbón (cobertizo abierto) ----------
export function estacionCarbon(seed = 29): Pieza {
  const w = 8, top = 4, roofH = 58, facH = 102, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  // interior oscuro
  for (let j = 0; j < facH; j++) for (let i = 6; i < W - 6; i++) {
    const n = noise2(i, j, seed);
    r.set(i, wallY + j, j < 30 ? '#161314' : n > 0.6 ? '#211d1e' : '#1c191a');
  }
  // montones de carbón
  const pile = (cx: number, by: number, rw: number, rh: number) => {
    for (let j = -rh; j <= 0; j++) for (let i = -rw; i <= rw; i++) {
      if ((i / rw) ** 2 + (j / rh) ** 2 > 1) continue;
      const n = noise2(cx + i, by + j, seed + 3);
      r.set(cx + i, by + j, n > 0.9 ? '#5a5662' : n > 0.75 ? '#3e3a42' : n > 0.3 ? '#2a272c' : '#201d21');
    }
  };
  pile(70, wallY + 92, 50, 34); pile(170, wallY + 96, 42, 30); pile(260, wallY + 90, 46, 36);
  // vigas y postes
  for (const px of [3, 3 * TILE - 3, 5 * TILE - 3, W - 9]) paintPost(r, px, wallY, facH);
  r.rect(0, wallY, W, 8, '#4a3828'); r.hline(0, wallY, W, '#6a5038'); r.hline(0, wallY + 8, W, OUT);
  for (let x = 6; x < W - 6; x += 40) { for (let k = 0; k < 18; k++) { r.set(x + k, wallY + 8 + k, '#4a3828'); r.set(x + k + 1, wallY + 8 + k, '#33271f'); } }
  lantern(r, 2 * TILE - 4, wallY + 12); lantern(r, 6 * TILE, wallY + 12);
  // tejado de pizarra oscura
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, seed);
  r.tint(2, top + 2, W - 4, roofH - 2, '#1a1718', 0.25);
  sign(r, 3 * TILE + 10, top + 16, 60, 26, iconCarbon);
  return { r, oy: -top };
}

// ---------- bocamina ----------
export function bocamina(seed = 31): Pieza {
  const w = 5, h = 4, W = w * TILE, H = h * TILE + 30;
  const r = new Raster(W, H);
  // montículo de roca
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - W / 2) / (W / 2), ny = (H - y) / H;
    const edge = 0.92 + smooth(x, y, 10, seed) * 0.16;
    if (nx * nx + (1 - ny) * (1 - ny) * 0.0 > edge || ny > 1 - Math.abs(nx) * 0.55 + (smooth(x, 0, 12, seed) - 0.5) * 0.2) continue;
    const b = smooth(x, y, 9, seed + 1);
    let c = b < 0.35 ? '#3a3638' : b < 0.6 ? '#454044' : b < 0.82 ? '#4f4a4e' : '#5d575b';
    const rk = noise2(Math.floor(x / 11), Math.floor((y + (Math.floor(x / 11) % 2) * 5) / 9), seed + 2);
    if ((x % 11 === 0 || (y + (Math.floor(x / 11) % 2) * 5) % 9 === 0) && rk > 0.3) c = '#2a2628';
    else if (noise2(x, y, seed + 4) > 0.95) c = '#6a6468';
    r.set(x, y, c);
  }
  r.outline(OUT);
  // portal de madera
  const px = 1.5 * TILE - 4, pw = 2 * TILE + 8, ph = 92, py = H - ph;
  r.rect(px, py, pw, ph, '#0e0c0d');
  for (let j = 0; j < ph; j++) for (let i = 8; i < pw - 8; i++) { const d = j / ph; r.set(px + i, py + j, d > 0.7 ? '#151213' : '#0b0a0a'); }
  paintPost(r, px, py, ph); paintPost(r, px + pw - 7, py, ph);
  r.rect(px - 6, py - 2, pw + 12, 12, '#5a4432'); r.hline(px - 6, py - 2, pw + 12, '#7a5e44'); r.frame(px - 7, py - 3, pw + 14, 14, OUT);
  lantern(r, px - 12, py + 14); lantern(r, px + pw + 2, py + 14);
  return { r, oy: H - h * TILE > 0 ? -(H - h * TILE) : 0 };
}

// ---------- estación de tren ----------
export function caseta(seed = 37): Pieza {
  // caseta de la estación: 5x4 con cartel y reloj
  const w = 5, top = 4, roofH = 60, facH = 96, W = w * TILE;
  const r = new Raster(W, top + roofH + facH);
  const wallY = top + roofH;
  // ladrillo rojo oscuro
  for (let y = 0; y < facH; y++) {
    const row = Math.floor(y / 6), off = (row % 2) * 6;
    for (let x = 6; x < W - 6; x++) {
      const lx = (x + off) % 12, ly = y % 6;
      let c = noise2(Math.floor((x + off) / 12), row, seed) > 0.5 ? '#6a3a2e' : '#743f31';
      if (lx === 0 || ly === 5) c = '#3a2420';
      r.set(x, wallY + y, c);
    }
  }
  r.tint(6, wallY, W - 12, 5, '#000000', 0.5);
  paintPost(r, 3, wallY, facH); paintPost(r, W - 9, wallY, facH);
  paintDoor(r, 2 * TILE + 5, wallY + facH - 78, seed);
  paintWindow(r, 8 + 14, wallY + 34, false); paintWindow(r, 4 * TILE - 10, wallY + 34, false);
  paintSlateRoof(r, 2, top + 2, W - 4, roofH - 2, seed);
  sign(r, TILE + 20, wallY + 6, 84, 18, (rr, cx, cy) => {
    // silueta de tren
    rr.rect(cx - 18, cy - 3, 30, 7, '#3a3134'); rr.rect(cx + 12, cy - 5, 6, 9, '#3a3134'); rr.rect(cx - 14, cy - 6, 4, 3, '#3a3134');
    for (const wx of [-14, -4, 6]) rr.rect(cx + wx, cy + 4, 4, 3, '#1b1718');
  });
  return { r, oy: -top };
}

// ---------- objetos ----------
export function farola(lit = true): Pieza {
  const r = new Raster(30, 104);
  r.rect(13, 20, 4, 80, '#2c2628'); r.vline(13, 20, 80, '#4a4246'); r.frame(12, 20, 6, 80, OUT);
  r.rect(9, 96, 12, 6, '#3a3336'); r.frame(8, 95, 14, 8, OUT);
  r.rect(7, 2, 16, 20, OUT);
  r.rect(8, 4, 14, 16, lit ? '#f6c65c' : '#4a4a52');
  if (lit) { r.rect(10, 6, 5, 7, '#fff2b8'); r.hline(8, 18, 14, '#d0923a'); }
  r.rect(5, 0, 20, 4, '#3a3134'); r.hline(5, 0, 20, OUT);
  return { r, oy: -64 };
}

export function tablon(): Pieza {
  const r = new Raster(72, 70);
  paintPost(r, 6, 20, 50); paintPost(r, 60, 20, 50);
  r.rect(0, 4, 72, 44, OUT); r.rect(2, 6, 68, 40, '#6a4e38'); r.rect(5, 9, 62, 34, '#8a6a4a');
  const papers: [number, number, number, number, string][] = [[8, 11, 16, 20, '#e8dcc0'], [27, 13, 18, 14, '#d8cca8'], [48, 11, 15, 24, '#efe6cf'], [26, 29, 20, 12, '#e0d4b4'], [9, 33, 14, 8, '#c9b48a']];
  for (const [x, y, w, h, c] of papers) {
    r.rect(x, y, w, h, c); r.frame(x, y, w, h, '#6a5a44');
    for (let k = 3; k < h - 2; k += 3) r.hline(x + 2, y + k, w - 5 - (k % 2) * 3, '#8a7a64');
    r.set(x + (w >> 1), y + 1, '#a03030');
  }
  r.rect(-1, 2, 74, 4, '#4a3828'); r.hline(-1, 2, 74, '#6a5038');
  return { r, oy: -30 };
}

export function carreta(): Pieza {
  const r = new Raster(40, 40);
  r.rect(2, 12, 36, 20, OUT); r.rect(3, 13, 34, 18, '#5a4434');
  for (let x = 3; x < 37; x += 8) r.vline(x, 13, 18, '#3a2a20');
  r.hline(3, 13, 34, '#7a5e48'); r.hline(3, 21, 34, '#3e2e24');
  for (let j = 0; j < 12; j++) for (let i = 0; i < 34; i++) {
    if (Math.abs(i - 17) > 17 - Math.max(0, 6 - j) * 2) continue;
    const n = noise2(i, j, 3);
    r.set(3 + i, 2 + j, n > 0.85 ? '#5a5662' : n > 0.4 ? '#2c292e' : '#222024');
  }
  for (const wx of [8, 28]) { r.rect(wx - 4, 30, 8, 8, OUT); r.rect(wx - 3, 31, 6, 6, '#4a4448'); r.set(wx, 33, '#8a8288'); }
  return { r, oy: -2 };
}

export function cajas(): Pieza {
  const r = new Raster(40, 48);
  const box = (x: number, y: number, s: number) => {
    r.rect(x, y, s, s, OUT); r.rect(x + 1, y + 1, s - 2, s - 2, '#8a6a48');
    r.frame(x + 2, y + 2, s - 4, s - 4, '#5e4630');
    for (let k = 0; k < s - 4; k++) { r.set(x + 2 + k, y + 2 + k, '#5e4630'); }
    r.hline(x + 1, y + 1, s - 2, '#a88660');
  };
  box(2, 20, 26); box(16, 2, 22);
  return { r, oy: -8 };
}

export function arbol(seed: number, tono: 'oscuro' | 'olivo' = 'olivo'): Pieza {
  const r = new Raster(96, 110);
  const pal = tono === 'olivo' ? ['#2a331c', '#3b4826', '#4c5c2e', '#5f7036', '#76873f'] : ['#1c2416', '#26311c', '#323f22', '#3f4e29', '#4f6030'];
  // tronco
  r.rect(42, 70, 12, 36, '#4a3626'); r.vline(43, 70, 36, '#64492f'); r.vline(52, 70, 36, '#33251a'); r.frame(41, 70, 14, 36, OUT);
  r.rect(36, 104, 24, 3, '#00000055');
  // copa: grupos redondos con luz arriba a la izquierda
  const blobs: [number, number, number][] = [[48, 44, 34], [28, 52, 20], [68, 52, 20], [40, 26, 20], [60, 28, 18], [48, 62, 22]];
  for (let y = 0; y < 100; y++) for (let x = 0; x < 96; x++) {
    let best = -1, lx = 0, ly = 0;
    for (const [cx, cy, rr] of blobs) {
      const d = Math.hypot(x - cx, y - cy) / (rr + (noise2(x >> 2, y >> 2, seed) - 0.5) * 5);
      if (d < 1 && (best < 0 || d < best)) { best = d; lx = (x - cx) / rr; ly = (y - cy) / rr; }
    }
    if (best < 0) continue;
    const light = -lx * 0.5 - ly * 0.7 + (noise2(x, y, seed + 1) - 0.5) * 0.5;
    const k = light > 0.6 ? 4 : light > 0.2 ? 3 : light > -0.2 ? 2 : light > -0.55 ? 1 : 0;
    r.set(x, y, pal[k]);
  }
  // hojas sueltas en el borde
  r.outline(OUT);
  return { r, oy: -76 };
}

export function roca(seed: number): Pieza {
  const r = new Raster(36, 26);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 36; x++) {
    const d = ((x - 18) / 17) ** 2 + ((y - 14) / 10) ** 2;
    if (d > 1 - noise2(x >> 2, y >> 2, seed) * 0.15) continue;
    const l = -(x - 18) / 17 * 0.4 - (y - 14) / 10 * 0.6;
    r.set(x, y, l > 0.35 ? '#857d76' : l > -0.1 ? '#6a635e' : '#4f4945');
  }
  r.outline(OUT);
  return { r, oy: 10 };
}

/** Alambrada: postes de madera y malla romboidal. vertical = tramo norte-sur. */
export function valla(vertical = false, rota = false): Pieza {
  if (!vertical) {
    const r = new Raster(TILE, 56);
    for (let y = 8; y < 44; y++) for (let x = 0; x < TILE; x++) {
      if (rota && x > 14 && x < 30 && y > 22) continue;
      const a = (x + y) % 7 === 0, b = (x - y + 70) % 7 === 0;
      if (a || b) r.set(x, y, (a && b) ? '#8a8a90' : '#5e5e66');
    }
    r.hline(0, 9, TILE, '#3a3a40'); r.hline(0, 26, TILE, '#3a3a40');
    paintPost(r, 1, 0, 50);
    r.rect(0, 48, TILE, 3, '#00000033');
    return { r, oy: -16 };
  }
  const r = new Raster(16, TILE + 50);
  paintPost(r, 5, 0, TILE + 46);
  for (let y = 4; y < TILE + 40; y += 6) r.set(8, y, '#8a8a90');
  return { r, oy: -50 };
}

/** Vías: traviesas y raíles sobre una casilla. */
export function via(vertical: boolean): Pieza {
  const r = new Raster(TILE, TILE);
  for (let k = 0; k < 4; k++) {
    const o = k * 10 + 2;
    if (vertical) { r.rect(4, o, 32, 5, '#4a3526'); r.hline(4, o, 32, '#6a4e38'); r.hline(4, o + 5, 32, '#2a1d15'); }
    else { r.rect(o, 4, 5, 32, '#4a3526'); r.vline(o, 4, 32, '#6a4e38'); r.vline(o + 5, 4, 32, '#2a1d15'); }
  }
  for (const p of [10, 28]) {
    if (vertical) { r.vline(p, 0, TILE, '#9a969c'); r.vline(p + 1, 0, TILE, '#5a565e'); }
    else { r.hline(0, p, TILE, '#9a969c'); r.hline(0, p + 1, TILE, '#5a565e'); }
  }
  return { r, oy: 0 };
}

/** Tarima de la Cosecha con atril y urna. 6 x 2 casillas. */
export function tarima(conUrna = true): Pieza {
  const W = 6 * TILE, H = 2 * TILE + 60;
  const r = new Raster(W, H);
  const y0 = 60;
  planks(r, 0, y0, W, 44, 41, ['#6a4e38', '#74563e', '#634834'], 10);
  for (let x = 0; x < W; x++) { r.set(x, y0, '#8a6c50'); }
  r.rect(0, y0 + 44, W, 36, '#3e2e24');
  for (let x = 0; x < W; x += 20) r.vline(x, y0 + 44, 36, '#2a1f18');
  r.frame(0, y0, W, 80, OUT);
  // escalones al frente
  for (let k = 0; k < 3; k++) { r.rect(W / 2 - 30 + k * 0, y0 + 80 - 12 + k * 4, 60, 4, k % 2 ? '#5a4030' : '#6a4e38'); }
  // atril
  r.rect(W / 2 - 16, y0 - 18, 32, 40, OUT); r.rect(W / 2 - 15, y0 - 17, 30, 38, '#5a3e2c'); r.hline(W / 2 - 15, y0 - 17, 30, '#7a5a40');
  r.rect(W / 2 - 6, y0 - 6, 12, 10, '#c99b45'); r.rect(W / 2 - 4, y0 - 4, 8, 6, '#e0b45a');
  if (conUrna) for (const ux of [44, W - 84]) {
    r.rect(ux, y0 + 4, 40, 20, '#4a3424'); r.frame(ux - 1, y0 + 3, 42, 22, OUT);
    for (let j = 0; j < 34; j++) for (let i = 0; i < 40; i++) {
      const d = ((i - 20) / 20) ** 2 + ((j - 17) / 17) ** 2;
      if (d > 1) continue;
      let c = d > 0.85 ? '#9ab0b8' : '#c8d8dc';
      if (j > 18 && d < 0.8) c = noise2(i, j, 5) > 0.4 ? '#f2ead8' : '#e0d4b8';
      if (i < 12 && j < 12 && d < 0.6) c = '#f4fafc';
      r.set(ux + i, y0 - 30 + j, c);
    }
  }
  return { r, oy: -60 };
}

/** Verja metálica cerrada (paso al 11). 2 casillas. */
export function verja(abierta = false): Pieza {
  const W = 2 * TILE, r = new Raster(W, 90);
  paintPost(r, 0, 4, 86); paintPost(r, W - 7, 4, 86);
  if (!abierta) {
    for (let x = 10; x < W - 8; x += 8) { r.rect(x, 12, 3, 74, '#4a4a52'); r.vline(x, 12, 74, '#7a7a84'); r.set(x + 1, 10, '#7a7a84'); r.set(x + 1, 9, '#7a7a84'); }
    for (const y of [20, 60]) { r.rect(6, y, W - 12, 4, '#3a3a42'); r.hline(6, y, W - 12, '#6a6a74'); }
    r.rect(W / 2 - 6, 40, 12, 12, '#8a6a2a'); r.frame(W / 2 - 7, 39, 14, 14, OUT); r.rect(W / 2 - 1, 44, 2, 4, OUT);
  }
  return { r, oy: -50 };
}

export function oveja(): Pieza {
  const r = new Raster(32, 26);
  for (let y = 4; y < 20; y++) for (let x = 4; x < 28; x++) {
    const d = ((x - 15) / 11) ** 2 + ((y - 11) / 8) ** 2;
    if (d <= 1) r.set(x, y, noise2(x >> 1, y >> 1, 9) > 0.5 ? '#e8e2d4' : '#d4cdbd');
  }
  r.rect(24, 8, 6, 7, '#3a3234'); r.set(26, 10, '#e8e2d4');
  for (const lx of [8, 12, 18, 22]) r.rect(lx, 19, 2, 5, '#3a3234');
  r.outline(OUT);
  return { r, oy: 8 };
}

export function humo(t: number, seed: number): Raster {
  // nubecillas de humo que suben (animado por t)
  const r = new Raster(30, 46);
  for (let k = 0; k < 3; k++) {
    const p = ((t * 0.35 + k / 3 + seed * 0.13) % 1);
    const cy = 40 - p * 40, cx = 15 + Math.sin(p * 5 + seed) * 5, rr = 4 + p * 6;
    const a = Math.round((1 - p) * 140).toString(16).padStart(2, '0');
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) if (Math.hypot(i, j) <= rr) r.set(cx + i, cy + j, `#b8b4ae${a}`);
  }
  return r;
}
