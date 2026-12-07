// Rutas a pie entre distritos (estructura de Pokémon Blanco y Negro, ART_DIRECTION §3b).
// Ruta 12: del tramo roto de la alambrada del 12 (borde norte del D12) hasta el puesto de control
// que cierra el camino hacia el 11. Camino de tierra que serpentea por el bosque, una pradera con
// hierba alta, el río con su puente, las ruinas de antes de Panem y la caseta del Capitolio.
import { Constructor, MapaDef } from './mapa';
import { TILE } from '../art/d12';
import { Pieza, arbol, roca, valla, caseta } from '../art/plaza';
import { arte, metaArte } from '../engine/arte';

export const RUTA12_W = 40, RUTA12_H = 50;
/** Columna del camino en el borde sur de la ruta (enlaza con el tramo roto de la alambrada del D12, x = 44). */
export const RUTA12_ENTRADA_X = 20;

const A = (k: string) => `d12c/${k}`;
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
const cache = new Map<string, Pieza>();
const pz = (k: string, f: () => Pieza) => () => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k)!; };

/** Casillas del camino: tramos [x, y, ancho, alto] de sur a norte. */
const CAMINO: [number, number, number, number][] = [
  [19, 40, 3, 10],   // entra desde la alambrada
  [19, 38, 11, 2],   // gira al este
  [27, 27, 3, 11],   // sube por la pradera hasta el río
  [27, 21, 3, 6],    // cruza el puente y sigue
  [13, 19, 17, 2],   // al oeste por las ruinas
  [13, 6, 3, 13],    // sube hasta el puesto de control
  [11, 3, 7, 3],     // explanada del puesto
];

export function construirRuta12(): MapaDef {
  const W = RUTA12_W, H = RUTA12_H;
  const b = new Constructor('ruta12', 'Ruta 12 · Bosque de la alambrada', W, H, true, 'bosque');
  const camino = new Set<number>();
  for (const [x, y, w, h] of CAMINO) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) camino.add(j * W + i);
  const enCamino = (x: number, y: number) => camino.has(y * W + x);

  // ---- suelos: pradera abierta en el centro, hierba junto al río, tierra en el camino
  b.suelo(4, 28, 32, 10, 'pradera').suelo(4, 26, 32, 2, 'hierba').suelo(4, 21, 32, 2, 'hierba');
  b.suelo(6, 13, 26, 8, 'hierba').suelo(8, 2, 14, 6, 'grava');
  b.suelo(0, 23, W, 3, 'agua'); b.bloquear(0, 23, W, 3);
  for (const [x, y, w, h] of CAMINO) b.suelo(x, y, w, h, 'tierra');
  b.suelo(27, 23, 3, 3, 'madera'); b.bloquear(27, 23, 3, 3, 0);   // el puente se pisa

  // ---- bosque espeso a los lados (el camino y los claros quedan libres)
  const claro = (x: number, y: number) => (x >= 4 && x < 36 && y >= 26 && y < 38) || (x >= 6 && x < 32 && y >= 13 && y < 21) || (x >= 8 && x < 26 && y >= 0 && y < 8) || (y >= 21 && y < 26);
  const arbolArte = (k: number, x: number, y: number) =>
    b.obj(`r_arbol${k}_${x}_${y}`, pz(`arbol_${k}`, () => arbol(40 + k, k % 2 ? 'oscuro' : 'olivo')), x, y, 1, 1, true, { dx: -40, lienzo: lamina(A(`arbol${k}`), 1, 6) });
  for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2; x < W; x += 2) {
    if (claro(x, y) || enCamino(x, y) || enCamino(x + 1, y) || enCamino(x - 1, y)) continue;
    arbolArte([0, 1, 2, 3, 4, 5][(x * 7 + y * 3) % 6]!, x, y);
  }
  // árboles sueltos en la pradera y arbustos al borde del camino
  for (const [x, y, k] of [[8, 30, 1], [33, 33, 3], [12, 35, 0], [23, 29, 4], [9, 15, 2], [30, 14, 5]] as const) arbolArte(k, x, y);
  for (const [x, y, k] of [[17, 41, 0], [23, 37, 2], [31, 31, 1], [26, 20, 0], [17, 12, 2], [11, 17, 1]] as const)
    b.obj(`r_arbusto_${x}_${y}`, pz(`roca_${x}`, () => roca(x)), x, y, 1, 1, true, { dx: -8, lienzo: lamina(A(`arbusto${k}`), 1, 4) });

  // ---- hierba alta de la pradera: se recogen hierbas (como en el 12)
  b.uso(7, 29, 'hierbas:r0').uso(15, 32, 'hierbas:r1').uso(33, 29, 'hierbas:r2').uso(21, 15, 'hierbas:r3');

  // ---- ruinas de antes de Panem: muros caídos (rocas) entre el río y el puesto
  const ruina = (id: string, x: number, y: number, w: number, ancho: number) =>
    b.obj(`${id}_${x}_${y}`, pz(`roca_${x * 3 + y}`, () => roca(x * 3 + y)), x, y, w, 1, true, { dx: Math.round((w * TILE - ancho) / 2), lienzo: lamina(A(id), 1, 4) });
  ruina('ruina_muro', 7, 16, 3, 136); ruina('ruina_muro2', 19, 14, 4, 154); ruina('ruina_columna', 25, 17, 2, 80); ruina('ruina_columna', 10, 13, 2, 80);
  b.uso(22, 15, 'ruinas');

  // ---- carteles de ruta
  b.obj('cartel_sur', pz('tocon_c', () => roca(5)), 22, 45, 1, 1, true, { dx: -2, lienzo: lamina(A('tablon'), 1, 2) }).uso(22, 45, 'cartel_ruta:sur');
  b.obj('cartel_rio', pz('tocon_c2', () => roca(6)), 30, 27, 1, 1, true, { dx: -2, lienzo: lamina(A('tablon'), 1, 2) }).uso(30, 27, 'cartel_ruta:rio');

  // ---- puesto de control del Capitolio: caseta, alambrada y la barrera cerrada
  b.obj('puesto', pz('caseta', () => caseta()), 19, 0, 5, 4, true, { lienzo: lamina(A('caseta'), 4), luces: metaArte(A('caseta'))?.luces });
  for (let x = 0; x < W; x++) {
    if (x >= 11 && x <= 23) continue;
    b.obj('alambrada', pz('valla', () => valla(false, false)), x, 1, 1, 1, true, { lienzo: lamina(A('valla'), 1, 2) });
  }
  for (let x = 11; x <= 16; x++) b.obj('barrera', pz('valla', () => valla(false, false)), x, 1, 1, 1, true, { lienzo: lamina(A('valla'), 1, 2) });
  for (let x = 11; x <= 16; x++) b.uso(x, 2, 'puesto_control');
  b.punto('puesto_guardia', 18, 3, 'down');

  // ---- enlace con el Distrito 12 (tramo roto de la alambrada, x = 43..45 en el D12)
  b.borde('down', { mapa: 'd12', desde: RUTA12_ENTRADA_X - 1, hasta: RUTA12_ENTRADA_X + 1, desp: 44 - RUTA12_ENTRADA_X, entrada: 0 });
  b.punto('ruta_sur', RUTA12_ENTRADA_X, H - 2, 'up');
  return b.d;
}
