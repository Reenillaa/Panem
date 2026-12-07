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
import { RUTA12_ENTRADA_X, RUTA12_H } from './rutas';
import { arte, metaArte, repetida } from '../engine/arte';

// ---------------------------------------------------------------- arte de la lámina D12-collage (fila 1)
// Generado por scripts/py/arte_collage.py en public/arte/d12c; si falta, se usa el arte procedural.
const A = (k: string) => `d12c/${k}`;
/** Imagen apoyada en el borde inferior de su huella (alto en casillas); extraOy la baja unos píxeles. */
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
/** Imagen repetida a lo ancho/alto (bordillos, raíles). */
const franja = (id: string, ancho: number, alto: number, desp: number) => () => {
  const c = repetida(id, ancho, alto); return c ? { c, oy: desp } : null;
};
const vacia = (): Pieza => ({ r: new Raster(1, 1), oy: 0 });
/** Luces que el generador anotó en el manifiesto para esa pieza. */
const luces = (id: string) => metaArte(id)?.luces;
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
  // ---- suelos: adoquín gris en la Veta y la plaza, losas claras en el centro de la plaza,
  //      carbón junto a la mina, hierba y Pradera al norte, sotobosque oscuro bajo los árboles
  b.suelo(0, 0, D12_W, 6, 'bosque').suelo(43, 0, 3, 7, 'tierra');
  b.borde('up', { mapa: 'ruta12', desde: 43, hasta: 45, desp: RUTA12_ENTRADA_X - 44, entrada: RUTA12_H - 1 });
  b.suelo(0, 6, D12_W, 4, 'pradera').suelo(0, 9, D12_W, 2, 'hierba');
  b.suelo(5, 11, 31, 33, 'adoquin');
  b.suelo(36, 11, 24, 24, 'adoquin').suelo(41, 18, 14, 8, 'losa');
  b.suelo(36, 35, 24, 9, 'grava').suelo(46, 41, 8, 2, 'losa');
  b.suelo(0, 11, 6, 35, 'carbon').suelo(5, 11, 10, 6, 'carbon');
  // ---- bosque: tres hileras de árboles al tresbolillo, las de atrás más oscuras
  const arbolArte = (k: number, x: number, y: number, solido = true) =>
    b.obj(`arbol${k}_${x}_${y}`, pz(`arbol_${k}`, () => arbol(40 + k, k % 2 ? 'oscuro' : 'olivo')), x, y, 1, 1, solido, { dx: -40, lienzo: lamina(A(`arbol${k}`), 1, 6) });
  // la senda del tramo roto (x = 43..45) atraviesa el bosque hasta el borde norte: lleva a la Ruta 12
  const senda = (x: number) => x >= 43 && x <= 45;
  for (let x = -1; x < D12_W + 1; x += 2) if (!senda(x)) arbolArte(4 + ((x * 7) & 1), x, 1);
  for (let x = 0; x < D12_W + 1; x += 2) if (!senda(x)) arbolArte([5, 4, 0, 1, 2][(x * 3) % 5] ?? 4, x, 3);
  for (let x = 1; x < D12_W; x += 3) if (x !== 43 && x !== 46) arbolArte([0, 1, 2, 3][(x * 5) % 4] ?? 0, x, 5);
  // ---- valla de la Pradera (el tramo roto de x=44 deja pasar al bosque)
  for (let x = 0; x < D12_W; x++) {
    const rota = x === 44;
    b.obj(rota ? 'valla_rota' : 'valla', pz(rota ? 'valla_rota' : 'valla', () => valla(false, rota)), x, 6, 1, 1, !rota, { lienzo: lamina(A(rota ? 'valla_rota' : 'valla'), 1, 2) });
  }
  for (const [x, y] of [[26, 5], [40, 4], [52, 5], [9, 4]]) b.obj(`tocon_${x}`, pz(`roca_${x}`, () => roca(x)), x, y, 1, 1, true, { dx: -2, lienzo: lamina(A('tocon'), 1, 2) });
  // Pradera: hierbas, trampa, ovejas, tocones, arbustos con flores y algún árbol suelto
  b.uso(40, 8, 'hierbas:0').uso(47, 9, 'hierbas:1').uso(55, 8, 'hierbas:2').uso(51, 8, 'trampa').uso(30, 4, 'hierbas:3');
  for (const [x, y] of [[33, 8], [36, 7], [58, 9]]) b.obj('oveja', pz('oveja', oveja), x, y, 1, 1, true, { dx: -6, lienzo: lamina(A('oveja'), 1, 2) }).uso(x, y, 'oveja');
  for (const [x, y, k] of [[21, 8, 2], [44, 9, 0], [57, 7, 2], [14, 9, 1]]) b.obj(`arbusto_${x}`, pz(`roca_${x}`, () => roca(x)), x, y, 1, 1, true, { dx: -8, lienzo: lamina(A(`arbusto${k}`), 1, 4) });
  b.obj('tocon_p', pz('roca_p', () => roca(3)), 38, 9, 1, 1, true, { dx: -2, lienzo: lamina(A('tocon'), 1, 2) });
  arbolArte(1, 17, 7); arbolArte(0, 29, 7);
  b.punto('pradera_1', 42, 8, 'down').punto('pradera_2', 49, 8, 'left').punto('pradera_3', 26, 8, 'down');
  // ---- mina y raíles
  b.obj('bocamina', pz('bocamina', () => bocamina()), 0, 7, 5, 4, true, { lienzo: lamina(A('bocamina'), 4), luces: luces(A('bocamina')) });
  b.uso(2, 10, 'galeria'); b.punto('mina_boca', 2, 12, 'up').punto('mina_1', 5, 12, 'left').punto('mina_2', 1, 13, 'right');
  if (v.galeriaSellada) b.obj('tablones', pz('tablones', tablones), 1, 10, 2, 1, true, { base: 11, dx: -8 });
  for (let y = 11; y < 45; y++) b.obj('via_v', pz('via_v', () => via(true)), 3, y, 1, 1, false, { base: 'suelo', dx: 2, lienzo: lamina(A('via_v'), 1) });
  for (let x = 4; x < 56; x++) b.obj('via_h', pz('via_h', () => via(false)), x, 44, 1, 1, false, { base: 'suelo', lienzo: lamina(A('via_h'), 1, -4) });
  for (let y = 38; y < 46; y++) if (y !== 44) b.obj('via_v', pz('via_v', () => via(true)), 55, y, 1, 1, false, { base: 'suelo', dx: 2, lienzo: lamina(A('via_v'), 1) });
  for (const [i, y] of [15, 23, 31].entries()) b.obj(`vagoneta${i % 2}`, pz('carreta', carreta), 3, y, 1, 1, true, { dx: -14, lienzo: lamina(A(i % 2 ? 'vagoneta_vacia' : 'vagoneta'), 1, 4) });
  for (const [x, y, k] of [[1, 18, 'monton'], [1, 27, 'saco'], [1, 36, 'monton'], [5, 40, 'saco']] as [number, number, string][])
    b.obj(`carbon_${x}_${y}`, pz('cajas', cajas), x, y, 1, 1, true, { dx: k === 'monton' ? -20 : 4, lienzo: lamina(A(k), 1, 2) });
  // ---- Estación de Carbón
  b.obj('estacion', pz('estacion', () => estacionCarbon()), 6, 11, 8, 4, true, { lienzo: lamina(A('estacion'), 4), luces: luces(A('estacion')) });
  for (let x = 7; x < 13; x++) b.uso(x, 14, 'estacion');
  b.punto('estacion_capataz', 10, 15, 'down').punto('estacion_1', 7, 16, 'up').punto('estacion_2', 12, 16, 'up').punto('estacion_3', 14, 15, 'left').punto('estacion_4', 5, 16, 'right');
  b.obj('cajas_e', pz('cajas', cajas), 14, 13, 1, 1, true, { lienzo: lamina(A('cajas'), 1, 2), dx: -10 });
  b.obj('barril_e', pz('barril', () => ({ r: barrel(), oy: 6 })), 15, 14, 1, 1, true, { dx: 4, lienzo: lamina(A('barril'), 1, 2) });
  b.obj('saco_e', pz('cajas', cajas), 14, 14, 1, 1, true, { dx: 4, lienzo: lamina(A('saco'), 1, 2) });
  // ---- la Veta: casas de teja y pizarra con bordillo de piedra delante
  CASAS.forEach((c, k) => {
    const key = `casa_${k}`;
    const id = A(`casa${k}`), meta = metaArte(id);
    if (meta && meta.casillas === c.w) { c.door = meta.puerta!; c.chim = meta.chimenea ?? undefined; }
    b.obj(key, pz(key, () => { const h = buildVetaHouse({ w: c.w, doorCol: c.door, windows: c.win, seed: 100 + k * 37, chimney: c.chim ?? null, rust: c.rust }); return { r: h.r, oy: h.dy }; }), c.x, c.y, c.w, 4, true,
      { lienzo: lamina(id, 4), luces: luces(id), ...(c.chim != null ? { humo: [c.chim * TILE + 12, meta ? -40 : -30] as [number, number] } : {}) });
    if (meta) b.bloquear(c.x, c.y - 1, c.w, 1);   // el tejado tapa la fila de detrás
    b.obj(`acera_${k}`, pz('vacia', vacia), c.x, c.y + 4, c.w, 1, false, { base: 'suelo', lienzo: franja(A('acera'), c.w * TILE, 16, 0) });
    // trastos al pie de la fachada (dentro de la huella, delante del muro): macetas, barriles, sacos
    const trasto = ['macetas', 'barril', 'saco', 'cajas', 'macetas', 'saco_grano'][k % 6], col = c.door >= 2 ? 0 : c.w - 1;
    b.obj(`trasto_${k}`, pz('vacia', vacia), c.x + col, c.y + 3, 1, 1, false, { base: c.y + 3.5, dx: trasto === 'cajas' ? -10 : col ? 6 : 2, lienzo: lamina(A(trasto), 1, 2) });
    const dx = c.x + c.door, dy = c.y + 3;
    if (k === 0) b.puerta(dx, dy, { mapa: 'casa', x: 4, y: 6, dir: 'up' });
    else b.uso(dx, dy, v.crespon === k ? 'crespon' : v.sinFiado === k ? 'sin_fiado' : 'casa_cerrada');
    if (v.crespon === k) b.obj('crespon', pz('crespon', crespon), dx, dy, 1, 1, false, { base: dy + 0.5, dx: 10 });
    if (v.sinFiado === k) b.obj('aviso', pz('aviso', avisoPuerta), dx, dy, 1, 1, false, { base: dy + 0.5, dx: 12 });
    b.punto(`casa:${k}`, ...frenteCasa(k), 'down');
  });
  b.punto('veta_1', 11, 23, 'right').punto('veta_2', 23, 23, 'down').punto('veta_3', 18, 30, 'left').punto('veta_4', 29, 30, 'down').punto('veta_5', 9, 37, 'up')
    .punto('veta_6', 22, 37, 'right').punto('veta_7', 34, 23, 'left').punto('veta_8', 34, 36, 'up').punto('veta_9', 28, 37, 'left').punto('veta_10', 16, 37, 'down');
  // detalles de la calle: barriles, cajas, sacos, macetas, tendederos y faroles como en la lámina
  for (const [x, y, k, dx] of [[11, 22, 'barril', 4], [29, 29, 'barril', 4], [18, 36, 'cajas', -10], [23, 22, 'macetas', -2], [5, 29, 'saco', 4], [34, 31, 'barril', 4], [11, 36, 'macetas', -2]] as [number, number, string, number][])
    b.obj(`deco_${x}_${y}`, pz('barril', () => ({ r: barrel(), oy: 6 })), x, y, 1, 1, true, { dx, lienzo: lamina(A(k), 1, 2) });
  for (const [x, y] of [[12, 16], [25, 16], [19, 38]]) b.obj(`tendedero_${x}`, pz('vacia', vacia), x, y, 4, 1, false, { dx: -8, lienzo: lamina(A('tendedero'), 1, 2) });
  for (const [x, y] of [[18, 21], [29, 35], [5, 24], [35, 28]]) b.obj(`farola_${x}_${y}`, pz('farola', () => farola()), x, y, 1, 1, true, { dx: 4, lienzo: lamina(A('farola'), 1, 2), luces: luces(A('farola')) });
  b.obj('gato', pz('vacia', vacia), 33, 23, 1, 1, false, { dx: 6, lienzo: lamina(A('gato'), 1, 2) });
  // ---- Hob (Mercado Negro)
  b.obj('hob', pz(`hob_${v.hobPrecintado}`, () => hob()), 6, 39, 7, 4, true, { lienzo: lamina(A('hob'), 4), luces: luces(A('hob')) });
  b.puerta(9, 42, { mapa: 'hob_in', x: 6, y: 7, dir: 'up' });
  if (v.hobPrecintado) b.obj('precinto', pz('precinto', () => { const r = new Raster(3 * TILE, 20); for (let x = 0; x < 3 * TILE; x++) r.rect(x, Math.round(4 + Math.sin(x / 9) * 3), 1, 6, Math.floor(x / 12) % 2 ? '#e8c43a' : '#1b1718'); return { r, oy: -70 }; }), 8, 42, 3, 1, false, { base: 42.6 });
  b.obj('cajas', pz('cajas', cajas), 13, 41, 1, 1, true, { dx: -10, lienzo: lamina(A('cajas'), 1, 2) }).punto('hob_1', 12, 43, 'left');
  b.obj('acera_hob', pz('vacia', vacia), 6, 43, 7, 1, false, { base: 'suelo', lienzo: franja(A('acera'), 7 * TILE, 16, 0) });
  // ---- plaza
  b.obj('justicia', pz('justicia', () => edificioJusticia()), 42, 12, 12, 6, true, { lienzo: lamina(A('justicia'), 6), luces: luces(A('justicia')) });
  b.uso(47, 17, 'puerta_justicia').uso(48, 17, 'puerta_justicia');
  b.obj('tablon', pz('tablon', tablon), 39, 19, 2, 1, true, { lienzo: lamina(A('tablon'), 1, 4) }); b.uso(39, 19, 'tablon').uso(40, 19, 'tablon');
  if (v.tarima) { b.obj('tarima', pz('tarima', () => tarima()), 45, 21, 6, 2, true); b.uso(46, 22, 'urna').uso(49, 22, 'urna'); }
  if (v.pantalla) b.obj('pantalla', pz('pantalla', pantalla), 46, 21, 4, 1, true);
  b.obj('panaderia', pz('panaderia', () => panaderia()), 37, 26, 6, 4, true, { lienzo: lamina(A('panaderia'), 4), luces: luces(A('panaderia')), humo: [4 * TILE + 4, -40] });
  b.puerta(38, 29, { mapa: 'panaderia_in', x: 4, y: 7, dir: 'up' });
  b.obj('clinica', pz('clinica', () => clinica()), 54, 26, 5, 4, true, { lienzo: lamina(A('clinica'), 4), luces: luces(A('clinica')) });
  b.puerta(56, 29, { mapa: 'clinica_in', x: 4, y: 7, dir: 'up' });
  for (const [x, y, w] of [[37, 30, 6], [54, 30, 5]]) b.obj(`acera_${x}`, pz('vacia', vacia), x, y, w, 1, false, { base: 'suelo', lienzo: franja(A('acera'), w * TILE, 16, 0) });
  for (const [x, y] of [[37, 18], [58, 18], [37, 24], [58, 24], [44, 32], [51, 32], [36, 30]]) b.obj('farola', pz('farola', () => farola()), x, y, 1, 1, true, { dx: 4, lienzo: lamina(A('farola'), 1, 2), luces: luces(A('farola')) });
  for (const [x, y, k] of [[38, 13, 0], [57, 13, 1], [55, 20, 3]]) arbolArte(k, x, y);
  for (const [x, y, k] of [[40, 16, 'arbusto2'], [41, 30, 'macetas'], [53, 30, 'macetas'], [44, 26, 'barril']] as [number, number, string][])
    b.obj(`plaza_deco_${x}`, pz('cajas', cajas), x, y, 1, 1, true, { dx: k.startsWith('arbusto') ? -8 : 2, lienzo: lamina(A(k), 1, 2) });
  b.punto('plaza_agente', 46, 19, 'down').punto('justicia_puerta', 49, 18, 'down');
  b.punto('plaza_1', 41, 23, 'right').punto('plaza_2', 52, 24, 'down').punto('plaza_3', 43, 28, 'up').punto('plaza_4', 50, 27, 'left').punto('plaza_5', 39, 31, 'right')
    .punto('plaza_6', 47, 30, 'down').punto('plaza_7', 55, 31, 'up').punto('plaza_8', 53, 20, 'left').punto('plaza_9', 40, 33, 'right');
  b.d.zonasZoom.push({ x: 36, y: 10, w: 24, h: 25, z: 0.8 });
  // ---- estación de tren y verja al 11
  b.obj('caseta', pz('caseta', () => caseta()), 47, 37, 5, 4, true, { lienzo: lamina(A('caseta'), 4), luces: luces(A('caseta')) });
  b.uso(49, 40, 'casa_cerrada');
  b.obj(v.verjaAbierta ? 'verja_abierta' : 'verja', pz(`verja_${v.verjaAbierta}`, () => verja(v.verjaAbierta)), 54, 45, 2, 1, !v.verjaAbierta, { base: 45 });
  b.uso(55, 45, 'verja').uso(54, 45, 'verja');
  b.uso(57, 43, 'aguja');
  b.obj('palanca', pz('palanca', () => { const r = new Raster(20, 40); r.rect(8, 4, 4, 30, '#5a5a62'); r.frame(7, 3, 6, 32, '#1b1718'); r.rect(4, 32, 12, 6, '#3a3a42'); r.rect(6, 0, 8, 6, '#b03030'); return { r, oy: -2 }; }), 57, 43, 1, 1, true, { dx: 10 });
  for (const [x, y, k] of [[45, 40, 'saco_grano'], [52, 40, 'cajas'], [58, 38, 'barril']] as [number, number, string][])
    b.obj(`anden_${x}`, pz('cajas', cajas), x, y, 1, 1, true, { dx: k === 'cajas' ? -10 : 4, lienzo: lamina(A(k), 1, 2) });
  b.punto('anden', 50, 42, 'down');
  // bordes: solo se sale por la verja abierta (sur) — el resto es muro invisible
  for (let x = 0; x < D12_W; x++) { b.bloquear(x, 0); b.bloquear(x, D12_H - 1); }
  for (let y = 0; y < D12_H; y++) { b.bloquear(0, y); b.bloquear(D12_W - 1, y); }
  b.bloquear(55, D12_H - 1, 1, 1, v.verjaAbierta ? 0 : 1);
  b.bloquear(43, 0, 3, 3, 0);   // la senda hacia la Ruta 12 queda libre hasta el borde
  return b.d;
}
