// Distrito 12 exterior (60 x 46 casillas): bosque y alambrada al norte, Pradera, mina y
// Estación de Carbón al oeste, la Veta en el centro, la plaza al este (zoom amplio) y la
// estación de tren al sureste con la verja hacia el 11. Lo que cambia con las decisiones
// (galería, crespón, aviso de «sin fiado», precinto del Hob, verja) se lee de `visible()`.
import { Constructor, MapaDef } from './mapa';
import { TILE, buildVetaHouse, barrel } from '../art/d12';
import {
  Pieza, panaderia, clinica, edificioJusticia, hob, estacionCarbon, bocamina, caseta, farola, tablon, carreta, cajas,
  arbol, roca, valla, via, tarima, verja, oveja,
} from '../art/plaza';
import { Raster } from '../art/raster';
import { visible } from '../game/historia';
import { arte, metaArte, repetida } from '../engine/arte';

// ---------------------------------------------------------------- arte de la lámina MAPA-12
/** Imagen de la lámina apoyada en el borde inferior de su huella (alto en casillas). */
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
/** Trozo de una franja repetible (bosque, valla, raíles) para la casilla x / y. */
const franja = (id: string, ancho: number, alto: number, ox: number, oy: number, desp: number) => () => {
  const c = repetida(id, ancho, alto, ox, oy); return c ? { c, oy: desp } : null;
};
/** Qué casa de la lámina va en cada solar de la Veta (mismo ancho en casillas). */
const ARTE_CASA = [1, 0, 3, 4, 2, 10, 5, 11, 7, 13, 8, 6, 14, 9, 16];
import type { Estado } from '../game/estado';

export const D12_W = 60, D12_H = 46;

/** Casas de la Veta: x, y (esquina de la huella), ancho, columna de puerta, ventanas, chimenea, óxido. */
export const CASAS: { x: number; y: number; w: number; door: number; win: number[]; chim?: number; rust?: { col: number; w: number }[] }[] = [
  { x: 12, y: 25, w: 6, door: 3, win: [1, 5], chim: 1 },                      // 0: tu casa
  { x: 6, y: 18, w: 5, door: 3, win: [1], rust: [{ col: 1, w: 1 }] },
  { x: 12, y: 18, w: 6, door: 4, win: [1], chim: 1 },
  { x: 19, y: 18, w: 4, door: 1, win: [2] },
  { x: 24, y: 18, w: 5, door: 1, win: [3], chim: 3, rust: [{ col: 2, w: 2 }] },
  { x: 30, y: 18, w: 4, door: 2, win: [0] },
  { x: 6, y: 25, w: 5, door: 2, win: [0, 4], chim: 1 },
  { x: 19, y: 25, w: 4, door: 2, win: [0] , rust: [{ col: 1, w: 1 }] },
  { x: 24, y: 25, w: 5, door: 1, win: [3, 4] },
  { x: 30, y: 25, w: 4, door: 1, win: [3], chim: 2 },
  { x: 6, y: 32, w: 5, door: 1, win: [3], rust: [{ col: 3, w: 1 }] },
  { x: 12, y: 32, w: 6, door: 2, win: [0, 4], chim: 4 },
  { x: 19, y: 32, w: 4, door: 1, win: [3] },
  { x: 24, y: 32, w: 5, door: 3, win: [1], chim: 1 },
  { x: 30, y: 32, w: 4, door: 2, win: [0], rust: [{ col: 1, w: 2 }] },
];
/** Delante de la puerta de cada casa (para las rutinas «casa:<id>»). */
export const frenteCasa = (k: number): [number, number] => { const c = CASAS[k]; return [c.x + c.door + 1, c.y + 4]; };

const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };

function crespon(): Pieza {
  const r = new Raster(20, 26);
  r.stamp([
    '..oooo..oooo..',
    '.okkkko.okkkko',
    'okkkkkkokkkkko',
    '.okkkkkkkkkko.',
    '..ookkkkkkoo..',
    '....okkkko....',
    '...okko.okko..',
    '..okko...okko.',
    '.okko.....okko',
    'okko.......oko',
  ], 3, 2, { o: '#0c0a0b', k: '#2a2628' });
  return { r, oy: -66 };
}
function avisoPuerta(): Pieza {
  const r = new Raster(16, 20);
  r.rect(0, 0, 16, 20, '#1b1718'); r.rect(1, 1, 14, 18, '#e8dcc0');
  for (let k = 4; k < 17; k += 3) r.hline(3, k, 10 - (k % 2) * 3, '#5a4a3a');
  r.rect(6, 0, 3, 2, '#a03030');
  return { r, oy: -58 };
}
function tablones(): Pieza {
  const r = new Raster(2 * TILE + 16, 96);
  const plank = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let t = 0; t <= n; t++) { const x = x0 + (x1 - x0) * t / n, y = y0 + (y1 - y0) * t / n; r.rect(x, y, 7, 7, '#6a4c36'); r.set(x, y, '#8a6a4c'); r.set(x + 6, y + 6, '#3a2a20'); }
  };
  plank(4, 10, 2 * TILE + 4, 80); plank(2 * TILE + 4, 10, 4, 80);
  r.rect(TILE - 4, 34, 22, 18, '#e8dcc0'); r.frame(TILE - 5, 33, 24, 20, '#1b1718'); r.rect(TILE + 3, 38, 8, 8, '#a03030');
  return { r, oy: -56 };
}
function pantalla(): Pieza {
  // pantalla de la plaza (en el regreso emite la vuelta del tributo)
  const r = new Raster(4 * TILE, 110);
  r.rect(0, 0, 4 * TILE, 74, '#1b1718'); r.rect(4, 4, 4 * TILE - 8, 66, '#3a4a5a');
  for (let y = 6; y < 68; y += 2) r.hline(6, y, 4 * TILE - 12, '#46586a');
  r.rect(4 * TILE / 2 - 2, 74, 4, 34, '#2a2628');
  return { r, oy: -70 };
}

export function construirD12(e: Estado): MapaDef {
  const v = visible(e);
  const b = new Constructor('d12', 'Distrito 12', D12_W, D12_H, true, 'grava');
  // ---- suelos
  b.suelo(0, 0, D12_W, 6, 'bosque');
  b.suelo(0, 4, D12_W, 2, 'pradera');
  b.suelo(0, 7, D12_W, 3, 'hierba').suelo(20, 7, 40, 3, 'pradera');
  b.suelo(36, 11, 24, 23, 'adoquin');
  b.suelo(46, 41, 8, 2, 'losa');
  b.suelo(0, 11, 6, 35, 'carbon');
  // ---- bosque y alambrada
  const conBosque = !!arte('d12/bosque');
  for (let x = 0; x < D12_W; x += conBosque ? 1 : 3) {
    if (conBosque) {
      // franja de copas de la lámina, dos hileras desplazadas para que no se note la repetición
      b.obj(`bosque_${x}`, pz(`bosque_${x}`, () => ({ r: new Raster(1, 1), oy: 0 })), x, 0, 1, 3, true, { lienzo: franja('d12/bosque', TILE, 90, (x * TILE) % 1396, 0, 3 * TILE - 90 - 30) });
      b.obj(`bosque2_${x}`, pz(`bosque2_${x}`, () => ({ r: new Raster(1, 1), oy: 0 })), x, 3, 1, 1, true, { lienzo: franja('d12/bosque', TILE, 90, (x * TILE + 611) % 1396, 0, TILE - 80) });
      continue;
    }
    const k = (x * 7) % 5;
    b.obj(`arbol_${k}`, pz(`arbol_${k}`, () => arbol(40 + k, k % 2 ? 'oscuro' : 'olivo')), x, 2 + (x % 2), 1, 1, true, { dx: -28 });
    if (x % 6 === 0) b.obj(`arbol_${k}b`, pz(`arbol_${k}b`, () => arbol(60 + k, 'oscuro')), x + 1, 0, 1, 1, true, { dx: -28 });
  }
  for (let x = 0; x < D12_W; x++) {
    const rota = x === 44;
    const lz = !rota && arte('d12/valla') ? { lienzo: franja('d12/valla', TILE, 64, (x * TILE) % 194, 0, TILE - 58) } : {};
    b.obj(rota ? 'valla_rota' : `valla_${x % 5}`, pz(rota ? 'valla_rota' : 'valla', () => valla(false, rota)), x, 6, 1, 1, !rota, lz);
  }
  for (const [x, y] of [[26, 5], [40, 4], [52, 5], [9, 4]]) b.obj(`roca_${x}`, pz(`roca_${x}`, () => roca(x)), x, y, 1, 1, true);
  // Pradera: hierbas, trampa y ovejas
  b.uso(40, 8, 'hierbas:0').uso(47, 9, 'hierbas:1').uso(55, 8, 'hierbas:2').uso(51, 8, 'trampa').uso(30, 4, 'hierbas:3');
  for (const [x, y] of [[33, 8], [36, 7], [58, 9]]) b.obj('oveja', pz('oveja', oveja), x, y, 1, 1, true).uso(x, y, 'oveja');
  b.punto('pradera_1', 42, 8, 'down').punto('pradera_2', 49, 8, 'left').punto('pradera_3', 26, 8, 'down');
  // ---- mina
  b.obj('bocamina', pz('bocamina', () => bocamina()), 0, 7, 5, 4, true, { lienzo: lamina('d12/bocamina', 4, 14) });
  b.uso(2, 10, 'galeria'); b.punto('mina_boca', 2, 12, 'up').punto('mina_1', 5, 12, 'left').punto('mina_2', 1, 13, 'right');
  if (v.galeriaSellada) b.obj('tablones', pz('tablones', tablones), 1, 10, 2, 1, true, { base: 11, dx: -8 });
  for (let y = 11; y < 45; y++) b.obj(`via_v${y % 5}`, pz('via_v', () => via(true)), 3, y, 1, 1, false, { base: 'suelo', ...(arte('d12/railes') ? { dx: -15, lienzo: franja('d12/railes', 70, TILE, 0, (y * TILE) % 200, 0) } : {}) });
  for (let x = 4; x < 56; x++) b.obj('via_h', pz('via_h', () => via(false)), x, 44, 1, 1, false, { base: 'suelo' });
  for (let y = 38; y < 46; y++) if (y !== 44) b.obj('via_v', pz('via_v', () => via(true)), 55, y, 1, 1, false, { base: 'suelo' });
  for (const [i, y] of [15, 23, 31].entries()) b.obj(`carreta${i % 2}`, pz('carreta', carreta), 3, y, 1, 1, true, arte('d12/vagoneta_via0') ? { dx: -17, lienzo: lamina(`d12/vagoneta_via${i % 2}`, 1, 6) } : { dx: 0 });
  // ---- Estación de Carbón
  b.obj('estacion', pz('estacion', () => estacionCarbon()), 6, 11, 8, 4, true);
  for (let x = 7; x < 13; x++) b.uso(x, 14, 'estacion');
  b.punto('estacion_capataz', 10, 15, 'down').punto('estacion_1', 7, 16, 'up').punto('estacion_2', 12, 16, 'up').punto('estacion_3', 14, 15, 'left').punto('estacion_4', 5, 16, 'right');
  b.obj('cajas_e', pz('cajas', cajas), 14, 13, 1, 1, true, { lienzo: lamina('d12/cajas1', 1, 2), dx: -6 });
  b.obj('barril', pz('barril', () => ({ r: barrel(), oy: 6 })), 15, 14, 1, 1, true, { dx: 7 });
  // ---- la Veta
  CASAS.forEach((c, k) => {
    const key = `casa_${k}`;
    const id = `d12/casa${ARTE_CASA[k]}`, meta = metaArte(id);
    if (meta && meta.casillas === c.w) { c.door = meta.puerta!; c.chim = meta.chimenea ? c.chim ?? 1 : undefined; }
    b.obj(key, pz(key, () => { const h = buildVetaHouse({ w: c.w, doorCol: c.door, windows: c.win, seed: 100 + k * 37, chimney: c.chim ?? null, rust: c.rust }); return { r: h.r, oy: h.dy }; }), c.x, c.y, c.w, 4, true,
      { ...(meta ? { lienzo: lamina(id, 4) } : {}), ...(c.chim != null && !meta ? { humo: [c.chim * TILE + 4, -30] as [number, number] } : {}) });
    if (meta) b.bloquear(c.x, c.y - 1, c.w, 1);   // detrás de la casa: el tejado de la lámina tapa esa fila
    const dx = c.x + c.door, dy = c.y + 3;
    if (k === 0) b.puerta(dx, dy, { mapa: 'casa', x: 4, y: 6, dir: 'up' });
    else b.uso(dx, dy, v.crespon === k ? 'crespon' : v.sinFiado === k ? 'sin_fiado' : 'casa_cerrada');
    if (v.crespon === k) b.obj('crespon', pz('crespon', crespon), dx, dy, 1, 1, false, { base: dy + 0.5, dx: 10 });
    if (v.sinFiado === k) b.obj('aviso', pz('aviso', avisoPuerta), dx, dy, 1, 1, false, { base: dy + 0.5, dx: 12 });
    b.punto(`casa:${k}`, ...frenteCasa(k), 'down');
  });
  b.punto('veta_1', 11, 23, 'right').punto('veta_2', 23, 23, 'down').punto('veta_3', 18, 30, 'left').punto('veta_4', 29, 30, 'down').punto('veta_5', 9, 37, 'up')
    .punto('veta_6', 22, 37, 'right').punto('veta_7', 34, 23, 'left').punto('veta_8', 34, 36, 'up').punto('veta_9', 28, 37, 'left').punto('veta_10', 16, 37, 'down');
  for (const [i, [x, y]] of [[11, 22], [29, 29], [18, 36]].entries()) b.obj(`barril${i}`, pz('barril', () => ({ r: barrel(), oy: 6 })), x, y, 1, 1, true, { dx: 1, lienzo: lamina(`d12/barril${i}`, 1, 4) });
  // ---- Hob
  b.obj('hob', pz(`hob_${v.hobPrecintado}`, () => hob()), 6, 39, 7, 4, true);
  b.puerta(9, 42, { mapa: 'hob_in', x: 6, y: 7, dir: 'up' });
  if (v.hobPrecintado) b.obj('precinto', pz('precinto', () => { const r = new Raster(3 * TILE, 20); for (let x = 0; x < 3 * TILE; x++) r.rect(x, Math.round(4 + Math.sin(x / 9) * 3), 1, 6, Math.floor(x / 12) % 2 ? '#e8c43a' : '#1b1718'); return { r, oy: -70 }; }), 8, 42, 3, 1, false, { base: 42.6 });
  b.obj('cajas', pz('cajas', cajas), 13, 41, 1, 1, true).punto('hob_1', 12, 43, 'left');
  // ---- plaza
  b.obj('justicia', pz('justicia', () => edificioJusticia()), 42, 12, 12, 6, true);
  b.uso(47, 17, 'puerta_justicia').uso(48, 17, 'puerta_justicia');
  b.suelo(46, 18, 4, 1, 'losa');
  b.obj('tablon', pz('tablon', tablon), 39, 19, 2, 1, true, { dx: 4 }); b.uso(39, 19, 'tablon').uso(40, 19, 'tablon');
  if (v.tarima) { b.obj('tarima', pz('tarima', () => tarima()), 45, 21, 6, 2, true); b.uso(46, 22, 'urna').uso(49, 22, 'urna'); }
  if (v.pantalla) b.obj('pantalla', pz('pantalla', pantalla), 46, 21, 4, 1, true);
  b.obj('panaderia', pz('panaderia', () => panaderia()), 37, 26, 6, 4, true, { humo: [4 * TILE + 4, -30] });
  b.puerta(38, 29, { mapa: 'panaderia_in', x: 4, y: 7, dir: 'up' });
  b.obj('clinica', pz('clinica', () => clinica()), 54, 26, 5, 4, true);
  b.puerta(56, 29, { mapa: 'clinica_in', x: 4, y: 7, dir: 'up' });
  for (const [x, y] of [[37, 18], [58, 18], [37, 24], [58, 24], [44, 32], [51, 32], [36, 30]]) b.obj('farola', pz('farola', () => farola()), x, y, 1, 1, true, { dx: 5 });
  b.punto('plaza_agente', 46, 19, 'down').punto('justicia_puerta', 49, 18, 'down');
  b.punto('plaza_1', 41, 23, 'right').punto('plaza_2', 52, 24, 'down').punto('plaza_3', 43, 28, 'up').punto('plaza_4', 50, 27, 'left').punto('plaza_5', 39, 31, 'right')
    .punto('plaza_6', 47, 30, 'down').punto('plaza_7', 55, 31, 'up').punto('plaza_8', 53, 20, 'left').punto('plaza_9', 40, 33, 'right');
  b.d.zonasZoom.push({ x: 36, y: 10, w: 24, h: 25, z: 0.8 });
  // ---- estación de tren y verja al 11
  b.obj('caseta', pz('caseta', () => caseta()), 47, 37, 5, 4, true);
  b.uso(49, 40, 'casa_cerrada');
  b.obj(v.verjaAbierta ? 'verja_abierta' : 'verja', pz(`verja_${v.verjaAbierta}`, () => verja(v.verjaAbierta)), 54, 45, 2, 1, !v.verjaAbierta, { base: 45 });
  b.uso(55, 45, 'verja').uso(54, 45, 'verja');
  b.uso(57, 43, 'aguja');
  b.obj('palanca', pz('palanca', () => { const r = new Raster(20, 40); r.rect(8, 4, 4, 30, '#5a5a62'); r.frame(7, 3, 6, 32, '#1b1718'); r.rect(4, 32, 12, 6, '#3a3a42'); r.rect(6, 0, 8, 6, '#b03030'); return { r, oy: -2 }; }), 57, 43, 1, 1, true, { dx: 10 });
  b.punto('anden', 50, 42, 'down');
  // bordes: solo se sale por la verja abierta (sur) — el resto es muro invisible
  for (let x = 0; x < D12_W; x++) { b.bloquear(x, 0); b.bloquear(x, D12_H - 1); }
  for (let y = 0; y < D12_H; y++) { b.bloquear(0, y); b.bloquear(D12_W - 1, y); }
  b.bloquear(55, D12_H - 1, 1, 1, v.verjaAbierta ? 0 : 1);
  return b.d;
}
