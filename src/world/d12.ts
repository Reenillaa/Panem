// Distrito 12 exterior (84 x 62 casillas), del plano fijo src/game/d12.json (scripts/py/d12_plano.py):
// bosque y alambrada al norte, la Pradera con el estanque, el muro de contención con dos escaleras,
// la mina y la Estación de Carbón al oeste, la Veta con sus calles en curva, la plaza al este y el andén
// con la vía que sale al sur por la verja hacia el 11. El suelo es una pieza pintada (d12m/suelo) con
// bordes orgánicos, bordillos y sombras de contacto; encima van árboles y vallas (d12m) y los edificios y
// trastos de la lámina D12-collage (d12c). Lo que cambia con las decisiones se lee de `visible()`.
import { Constructor, MapaDef } from './mapa';
import { TILE, Suelo } from '../art/d12';
import { Pieza, tarima } from '../art/plaza';
import { Raster } from '../art/raster';
import { visible } from '../game/historia';
import { arte, metaArte } from '../engine/arte';
import type { Estado } from '../game/estado';
import type { DirKey } from '../engine/input';
import D12 from '../game/d12.json';

interface Plano12 {
  w: number; h: number; plano: string[];
  edificios: { id: string; x: number; y: number; w: number; h: number; puerta: number; ancho_puerta?: number; a?: string; uso?: string; casa?: number }[];
  casas: { id: string; x: number; y: number; w: number; h: number; puerta: number }[];
  puntos: Record<string, (number | string)[]>;
  usos: Record<string, number[]>;
}
const P = D12 as unknown as Plano12;
export const D12_W = P.w, D12_H = P.h;

/** Casas de la Veta (huella y columna de puerta), en el orden de los índices de la historia. */
export const CASAS = P.casas.map((c) => ({ x: c.x, y: c.y, w: c.w, door: c.puerta }));
/** Punto con nombre del plano del 12 (anden, casa_frente, panaderia_frente…). */
export function punto12(n: string): [number, number, DirKey] {
  const p = P.puntos[n]; if (!p) throw new Error(`punto del 12 desconocido: ${n}`);
  return [p[0] as number, p[1] as number, (p[2] as DirKey) ?? 'down'];
}
/** Delante de la puerta de cada casa (para las rutinas «casa:<id>»). */
export const frenteCasa = (k: number): [number, number] => { const p = punto12(`casa:${k}`); return [p[0], p[1]]; };

// ---------------------------------------------------------------- piezas
const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };
const vacia = (): Pieza => ({ r: new Raster(1, 1), oy: 0 });
/** Imagen apoyada en el borde inferior de su huella (alto en casillas); extraOy la baja unos píxeles. */
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
const ancho = (id: string) => metaArte(id)?.w ?? TILE;
const luces = (id: string) => metaArte(id)?.luces;
const hs = (x: number, y: number) => (((x * 2654435761) ^ (y * 40503)) >>> 0);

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
function precinto(): Pieza {
  const r = new Raster(3 * TILE, 20);
  for (let x = 0; x < 3 * TILE; x++) r.rect(x, Math.round(4 + Math.sin(x / 9) * 3), 1, 6, Math.floor(x / 12) % 2 ? '#e8c43a' : '#1b1718');
  return { r, oy: -70 };
}

/** Suelo de cada letra del plano (pasos, sonido); las de objeto quedan en hierba. */
const SUELO12: Record<string, Suelo> = {
  '.': 'hierba', p: 'pradera', k: 'bosque', '=': 'adoquin', ':': 'tierra', c: 'carbon', _: 'losa', a: 'madera',
  R: 'roca', W: 'roca', S: 'losa', '~': 'agua', v: 'grava', T: 'bosque', F: 'pradera', h: 'tierra',
};
/** Casillas que no se pisan aunque no lleven pieza encima (ladera, muro, agua, tejados, borde de árboles). */
const MACIZO = new Set(['R', 'W', '~', '#', 'T']);

export function construirD12(e: Estado): MapaDef {
  const v = visible(e);
  const b = new Constructor('d12', 'Distrito 12', P.w, P.h, true, 'hierba');
  b.d.fondo = 'd12m/suelo';
  const at = (x: number, y: number) => P.plano[y]?.[x] ?? 'T';
  /** Pone una pieza de arte (grupo/pieza) centrada en su huella con el pie en la última fila. */
  const pon = (id: string, x: number, y: number, solido: boolean, o: { oy?: number; dx?: number; w?: number; h?: number; base?: number | 'suelo'; luz?: boolean; humo?: [number, number] } = {}) => {
    const w = o.w ?? 1, h = o.h ?? 1;
    b.obj(`${id}:${o.oy ?? 0}`, vacia, x, y, w, h, solido, {
      lienzo: lamina(id, h, o.oy ?? 0), dx: o.dx ?? Math.round((w * TILE - ancho(id)) / 2),
      ...(o.base !== undefined ? { base: o.base } : {}), ...(o.luz ? { luces: luces(id) } : {}), ...(o.humo ? { humo: o.humo } : {}),
    });
  };

  // ---- suelo lógico y casillas macizas
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const c = at(x, y), s = SUELO12[c]; if (s) b.suelo(x, y, 1, 1, s);
    if (MACIZO.has(c)) b.bloquear(x, y);
  }

  // ---- todo lo que va en el plano letra a letra
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const c = at(x, y), h = hs(x, y), j = (h >> 5) % 5 - 2;
    switch (c) {
      case 'T': {
        // borde de bosque: copas al tresbolillo (una de cada dos casillas en filas pares), las del norte más oscuras
        if (y % 2 || (x + (y >> 1)) % 2) break;
        const id = y < 8 || y > 58 ? `d12m/bosque${h % 3}` : `d12m/${['bosque0', 'arbolv0', 'bosque1', 'arbolv1', 'bosque2'][h % 5]}`;
        pon(id, x, y, true, { oy: 8 + (h >> 7) % 6, dx: Math.round((TILE - ancho(id)) / 2) + j * 3 });
        break;
      }
      case 'n': {
        if (at(x, y + 1) === 'n') { b.bloquear(x, y); break; }
        const id = y < 18 ? `d12m/arbolv${h % 2}` : `d12m/arbol${h % 3}`;
        pon(id, x, y, true, { oy: 8, dx: Math.round((TILE - ancho(id)) / 2) + j * 2 });
        break;
      }
      case 'm': {
        // seto: solo se dibuja la mata de abajo de cada columna (las de encima quedan tapadas por ella)
        if (at(x, y + 1) === 'm') { b.bloquear(x, y); break; }
        pon(`d12m/arbusto${h % 4}`, x, y, true, { oy: 4, dx: Math.round((TILE - 60) / 2) + j });
        break;
      }
      case '*': pon(`d12m/flores${h % 2}`, x, y, false, { oy: 2, base: y + 0.4 }); break;
      case 't': pon('d12m/tocon', x, y, true, { oy: 2 }); break;
      case 'r': pon('d12m/rocas', x, y, true, { oy: 2 }); break;
      case 'j': pon('d12m/juncos', x, y, false, { oy: 2 }); break;
      case 'F': pon('d12m/alambrada', x, y, true, { oy: 2, dx: 0 }); break;
      case 'h': pon('d12m/alambrada_hueco', x, y, false, { oy: 2, dx: 0, base: y + 0.5 }); break;
      case 'f': {
        const m = (k: string) => (k === 'f' ? '1' : '0');
        pon(`d12m/valla${m(at(x, y - 1))}${m(at(x + 1, y))}${m(at(x, y + 1))}${m(at(x - 1, y))}`, x, y, true, { oy: 4, dx: 0 });
        break;
      }
      case 'l': pon('d12c/farola', x, y, true, { oy: 2, luz: true }); break;
      case 'B': pon('d11/banco', x, y, true, { oy: 2 }); break;
      case 'x': pon('d12c/barril', x, y, true, { oy: 2 }); break;
      case 'z': pon('d12c/cajas', x, y, true, { oy: 2 }); break;
      case 's': pon(h % 2 ? 'd12c/saco' : 'd12c/saco_grano', x, y, true, { oy: 2 }); break;
      case 'o': pon('d12c/monton', x, y, true, { oy: 2 }); break;
      case 'w': pon(h % 2 ? 'd12c/vagoneta' : 'd12c/vagoneta_vacia', x, y, true, { oy: 4 }); break;
      case 'M': pon('d12c/macetas', x, y, true, { oy: 2 }); break;
      case 'g': pon('d12c/gato', x, y, false, { oy: 2 }); break;
      case 'O': pon('d12c/oveja', x, y, true, { oy: 2 }); b.uso(x, y, 'oveja'); break;
      case 'L': if (at(x - 1, y) !== 'L') pon('d12c/tendedero', x, y, false, { w: 2, oy: 2, base: y + 0.2 }); break;
      case 'Z': if (at(x - 1, y) !== 'Z') pon('d12c/tablon', x, y, true, { w: 2, oy: 4 }); else b.bloquear(x, y); break;
      case 'A': pon('d12m/palanca', x, y, true, { oy: 2 }); break;
      case 'V': {
        if (at(x - 1, y) !== 'V') pon(v.verjaAbierta ? 'd12m/verja_abierta' : 'd12m/verja', x, y, false, { w: 2, oy: 4, base: y + 0.9 });
        b.uso(x, y, 'verja'); b.bloquear(x, y, 1, 1, v.verjaAbierta ? 0 : 1);
        break;
      }
    }
  }

  // ---- edificios: fachada de la lámina apoyada en la fila de abajo de su huella
  for (const ed of P.edificios) {
    const id = `d12c/${ed.id}`, meta = metaArte(id);
    const humo: [number, number] | undefined = ed.id === 'panaderia' ? [4 * TILE + 4, -40] : meta?.chimenea != null ? [meta.chimenea * TILE + 12, -40] : undefined;
    pon(id, ed.x, ed.y, true, { w: ed.w, h: ed.h, dx: 0, luz: true, humo });
    const py = ed.y + ed.h - 1;
    if (ed.casa !== undefined) {
      const k = ed.casa, dx = ed.x + ed.puerta;
      if (k === 0) b.puerta(dx, py, { mapa: 'casa', x: 4, y: 6, dir: 'up' });
      else b.uso(dx, py, v.crespon === k ? 'crespon' : v.sinFiado === k ? 'sin_fiado' : 'casa_cerrada');
      if (v.crespon === k) b.obj('crespon', pz('crespon', crespon), dx, py, 1, 1, false, { base: py + 0.5, dx: 10 });
      if (v.sinFiado === k) b.obj('aviso', pz('aviso', avisoPuerta), dx, py, 1, 1, false, { base: py + 0.5, dx: 12 });
      continue;
    }
    if (ed.id === 'estacion') { for (let x = ed.x + 1; x < ed.x + ed.w - 1; x++) b.uso(x, py, 'estacion'); continue; }
    for (let k = 0; k < (ed.ancho_puerta ?? 1); k++) {
      const px = ed.x + ed.puerta + k;
      if (ed.a) b.puerta(px, py, { mapa: ed.a, x: ed.a === 'hob_in' ? 6 : 4, y: 7, dir: 'up' });
      else if (ed.uso) b.uso(px, py, ed.uso);
    }
  }
  const boca = P.edificios.find((d) => d.id === 'bocamina')!, hob = P.edificios.find((d) => d.id === 'hob')!;
  if (v.galeriaSellada) b.obj('tablones', pz('tablones', tablones), boca.x + boca.puerta - 1, boca.y + 3, 2, 1, true, { base: boca.y + 4, dx: -8 });
  if (v.hobPrecintado) b.obj('precinto', pz('precinto', precinto), hob.x + hob.puerta - 1, hob.y + 3, 3, 1, false, { base: hob.y + 3.6 });

  // ---- plaza: tarima con urnas el día de la cosecha, pantalla en el regreso
  const [tx, ty] = punto12('tarima');
  if (v.tarima) b.obj('tarima', pz('tarima', () => tarima()), tx, ty, 6, 2, true);
  if (v.pantalla) b.obj('pantalla', pz('pantalla', pantalla), tx + 1, ty, 4, 1, true);
  for (const [k, [x, y]] of Object.entries(P.usos)) {
    const uso = k.replace(/_\d+$/, '');
    if (uso === 'urna' && !v.tarima) continue;
    b.uso(x, y, uso);
  }
  b.d.zonasZoom.push({ x: 56, y: 19, w: 26, h: 27, z: 0.85 });

  // ---- puntos con nombre
  for (const [k, p] of Object.entries(P.puntos)) if (p.length >= 2) b.punto(k, p[0] as number, p[1] as number, p[2] as DirKey | undefined);

  // bordes: muro invisible (la salida es la verja del sur, por la vía)
  for (let x = 0; x < P.w; x++) { b.bloquear(x, 0); b.bloquear(x, P.h - 1); }
  for (let y = 0; y < P.h; y++) { b.bloquear(0, y); b.bloquear(P.w - 1, y); }
  return b.d;
}
