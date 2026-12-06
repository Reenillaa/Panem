// Mapas de los distritos que siguen al 12. Cada exterior sale de un plano fijo (src/game/dNN.json,
// generado por scripts/py/dNN_plano.py) que comparte con su arte: el suelo es una pieza pintada
// (arte «dNN/suelo») y encima van los árboles, vallas, farolas, edificios y trastos de la fila 1 de su
// lámina. Los interiores (filas 2 y 3) usan las paredes y muebles de la misma lámina.
// Lo que cambia con las decisiones del conflicto (acequia seca o con agua, naranjos enfermos, quemados o
// curados, compuerta con candado, verja de salida) se decide aquí leyendo el estado.
import { Constructor, MapaDef } from './mapa';
import type { Pieza } from '../art/plaza';
import { tarima } from '../art/plaza';
import { Raster } from '../art/raster';
import { TILE, Suelo } from '../art/d12';
import { arte, metaArte } from '../engine/arte';
import type { Estado } from '../game/estado';
import { visibleDistrito } from '../game/capitulos';
import type { DirKey } from '../engine/input';
import D11 from '../game/d11.json';
import D10 from '../game/d10.json';
import D9 from '../game/d9.json';

interface Plano {
  w: number; h: number; plano: string[];
  edificios: { id: string; x: number; y: number; w: number; h: number; puerta: number; ancho_puerta?: number; a?: string; uso?: string }[];
  puestos: { x: number; y: number; w: number }[];
  casas: string[];
  puntos: Record<string, (number | string)[]>;
}

const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };
const vacia = (): Pieza => ({ r: new Raster(1, 1), oy: 0 });
/** Pieza de lámina con el pie en el borde de abajo de su huella (alto en casillas) y un ajuste fino. */
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
const ancho = (id: string) => metaArte(id)?.w ?? TILE;
const luces = (id: string) => metaArte(id)?.luces;
const hs = (x: number, y: number) => (((x * 2654435761) ^ (y * 40503)) >>> 0);

const SUELO: Record<string, Record<string, Suelo>> = {
  d11: { ':': 'tierra', '=': 'adoquin', '_': 'losa', '~': 'agua', w: 'tierra', p: 'losa', b: 'madera', '|': 'grava' },
  d10: { ':': 'tierra', '=': 'losa', '_': 'losa', e: 'losa', m: 'losa', r: 'arena', y: 'pradera', '|': 'grava' },
  d9: { ':': 'tierra', '=': 'adoquin', '_': 'losa', y: 'pradera', w: 'pradera', R: 'pradera', '|': 'grava' },
};
/** Planos fijos de cada exterior (src/game/dNN.json). */
const PLANOS: Record<string, Plano> = { d11: D11 as Plano, d10: D10 as Plano, d9: D9 as Plano };

/** Lo que se ve distinto en el 11 según el conflicto (ver capitulos.visibleDistrito). */
export const visibleD11 = visibleDistrito;

function exterior(id: string, nombre: string, P: Plano, grupo: string, e: Estado): { b: Constructor; pon: (pieza: string, x: number, y: number, solido: boolean, o?: { oy?: number; dx?: number; w?: number; h?: number; base?: number | 'suelo'; luz?: boolean }) => void } {
  const b = new Constructor(id, nombre, P.w, P.h, true, 'hierba');
  b.d.fondo = `${grupo}/suelo`;
  const A = (k: string) => `${grupo}/${k}`;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const s = SUELO[grupo]?.[P.plano[y][x]]; if (s) b.suelo(x, y, 1, 1, s); }
  const pon = (pieza: string, x: number, y: number, solido: boolean, o: { oy?: number; dx?: number; w?: number; h?: number; base?: number | 'suelo'; luz?: boolean } = {}) => {
    const w = o.w ?? 1, h = o.h ?? 1, id = A(pieza);
    b.obj(`${pieza}:${o.oy ?? 0}`, vacia, x, y, w, h, solido, {
      lienzo: lamina(id, h, o.oy ?? 0), dx: o.dx ?? Math.round((w * TILE - ancho(id)) / 2),
      ...(o.base !== undefined ? { base: o.base } : {}), ...(o.luz ? { luces: luces(id) } : {}),
    });
  };
  // edificios: fachada apoyada en la fila de abajo de la huella; puerta a su interior o con su uso
  for (const ed of P.edificios) {
    pon(ed.id, ed.x, ed.y, true, { w: ed.w, h: ed.h, dx: 0, luz: true });
    if (ed.y > 4 && ed.id !== 'estacion') b.bloquear(ed.x, ed.y - 1, ed.w, 1);
    for (let k = 0; k < (ed.ancho_puerta ?? 1); k++) {
      const px = ed.x + ed.puerta + k, py = ed.y + ed.h - 1;
      if (ed.a) { const s = INTERIORES[ed.a]; b.puerta(px, py, { mapa: ed.a, x: s.salida, y: s.h - 2, dir: 'up' }); }
      else if (ed.uso) b.uso(px, py, ed.uso);
    }
  }
  for (const [k, v] of Object.entries(P.puntos)) if (v.length >= 2) b.punto(k, v[0] as number, v[1] as number, v[2] as DirKey | undefined);
  // bordes: muro invisible
  for (let x = 0; x < P.w; x++) { b.bloquear(x, 0); b.bloquear(x, P.h - 1); }
  for (let y = 0; y < P.h; y++) { b.bloquear(0, y); b.bloquear(P.w - 1, y); }
  return { b, pon };
}

// =================================================================================================
// DISTRITO 11
// =================================================================================================
function d11(e: Estado): MapaDef {
  const P = D11 as Plano, v = visibleD11(e);
  const { b, pon } = exterior('d11', 'Distrito 11', P, 'd11', e);
  const at = (x: number, y: number) => P.plano[y]?.[x] ?? 'T';
  let fruta = 0;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const c = at(x, y), h = hs(x, y), j = (h >> 5) % 5 - 2;
    switch (c) {
      case 'T': {
        // seto de naranjos oscuros: una copa cada dos casillas, todas sólidas (sin tapar la vía)
        b.bloquear(x, y);
        if (at(x - 1, y) === '|') break;
        const junto = at(x - 2, y) === '|' ? 22 : 0;
        if ((x + y) % 2 === 0 || junto) pon(`seto${h % 3}`, x, y, true, { oy: 4 + (h >> 7) % 4, dx: Math.round((TILE - ancho(`d11/seto0`)) / 2) + j * 2 + junto });
        break;
      }
      case 'P': pon('pozo', x, y, true, { oy: 2 }); b.uso(x, y, 'pozo'); break;
      case 'q': pon('barril_flores', x, y, true, { oy: 2 }); break;
      case 'n': case 'N': {
        const oeste = x < 13;
        let id = `naranjo${h % 3}`;
        if (c === 'N' && v.enfermos) id = 'naranjo_enfermo';
        else if (c === 'N' && v.quemados) id = 'tocon_quemado';
        else if (oeste && v.mustio) id = 'naranjo_mustio';
        pon(id, x, y, true, { oy: id === 'tocon_quemado' ? 2 : 8 + (h >> 6) % 4, dx: Math.round((TILE - ancho(`d11/${id}`)) / 2) + j * 2 });
        if (c === 'N') b.uso(x, y, 'naranjo_enfermo');
        else if (!oeste) b.uso(x, y, `fruta:${fruta++}`);
        break;
      }
      case 'f': pon('valla', x, y, true, { oy: 2 }); break;
      case 'l': pon('farola', x, y, true, { oy: 2, luz: true }); break;
      case '*': pon(`flores${h % 2}`, x, y, true, { oy: 2 }); break;
      case 'c': pon('cajas', x, y, true, { oy: 2 }); b.uso(x, y, 'cesta'); break;
      case 'k': pon('cesta', x, y, true, { oy: 2 }); b.uso(x, y, 'cesta'); break;
      case 'e': pon('escalera', x, y, true, { oy: 2 }); b.uso(x, y, 'trabajo:cosechar'); break;
      case 'B': pon('banco', x, y, true, { oy: 2 }); break;
      case 'm': pon('carretilla', x, y, true, { oy: 2 }); break;
      case 'G': pon(v.candado ? 'compuerta_candado' : 'compuerta', x, y, true, { oy: 4 }); b.uso(x, y, 'compuerta'); break;
      case 'R': pon('rueda', x, y, true, { oy: 4 }); b.uso(x, y, 'trabajo:riego'); break;
      case 'A': pon('palanca', x, y, true, { oy: 2 }); b.uso(x, y, 'aguja'); break;
      case 'Z': if (at(x - 1, y) !== 'Z') pon('tablon', x, y, true, { w: 2, oy: 4, dx: 0 }); b.uso(x, y, 'tablon'); break;
      case 'V': {
        if (at(x - 1, y) !== 'V') pon(v.verjaAbierta ? 'verja_abierta' : 'verja', x, y, false, { w: 2, oy: 4, dx: 0, base: y + 0.9 });
        b.uso(x, y, 'verja'); b.bloquear(x, y, 1, 1, v.verjaAbierta ? 0 : 1);
        break;
      }
      case 'w': {
        b.bloquear(x, y);
        if (!v.seco) {
          const con = (c: string) => 'wGb'.includes(c);
          const bits = (con(at(x, y - 1)) ? 8 : 0) | (con(at(x + 1, y)) ? 4 : 0) | (con(at(x, y + 1)) ? 2 : 0) | (con(at(x - 1, y)) ? 1 : 0);
          b.obj(`agua${bits}`, vacia, x, y, 1, 1, true, { base: 'suelo', lienzo: lamina(`d11/agua${bits}`, 1), dx: 0 });
        }
        break;
      }
      case '~': case '|': case '#': b.bloquear(x, y); break;
    }
  }
  // puestos del mercado: toldo a rayas con la fruta; quien vende, detrás del mostrador
  P.puestos.forEach((p, i) => {
    pon(`puesto${i}`, p.x, p.y, false, { w: p.w, h: 2, dx: 0, base: p.y + 1.6 });
    for (let k = 0; k < p.w; k++) { b.bloquear(p.x + k, p.y + 1); b.d.mostrador.add(b.i(p.x + k, p.y + 1)); }
    b.bloquear(p.x, p.y); b.bloquear(p.x + p.w - 1, p.y);
  });
  // las casas del plano, para las rutinas de la noche
  // tarima de la Cosecha delante del Ayuntamiento
  if (v.tarima) { const t = P.puntos.tarima as number[]; b.obj('tarima', pz('tarima', () => tarima()), t[0], t[1], 6, 2, true); }
  b.d.zonasZoom.push({ x: 14, y: 3, w: 30, h: 18, z: 0.85 });
  return b.d;
}

// =================================================================================================
// DISTRITO 10
// =================================================================================================
function d10(e: Estado): MapaDef {
  const P = PLANOS.d10, v = visibleDistrito(e);
  const { b, pon } = exterior('d10', 'Distrito 10', P, 'd10', e);
  const at = (x: number, y: number) => P.plano[y]?.[x] ?? 'T';
  const corral = (x: number, y: number) => x < 12 && y > 21 && y < 31;
  const valla = (c: string) => 'fK'.includes(c);
  let vaca = 0;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const c = at(x, y), h = hs(x, y), j = (h >> 5) % 5 - 2;
    switch (c) {
      case 'T': {
        // borde de rocas grises y árboles (pinos sobre el pasto); una pieza cada dos casillas, sin tapar la vía
        b.bloquear(x, y);
        if (at(x - 1, y) === '|') break;
        const junto = at(x - 2, y) === '|' ? 22 : 0;
        if ((x + y) % 2 !== 0 && !junto) break;
        const pasto = y < 2 && x < 47;
        const id = pasto ? (h % 3 === 0 ? `pino${h % 2 ? '' : '1'}` : `roca${h % 3}`) : (h % 5 < 2 ? `roca${h % 3}` : `arbol${h % 3}`);
        pon(id, x, y, true, { oy: 4 + (h >> 7) % 4, dx: Math.round((TILE - ancho(`d10/${id}`)) / 2) + j * 2 + junto });
        break;
      }
      case 'n': { const id = `arbol${h % 3}`; pon(id, x, y, true, { oy: 6 + (h >> 6) % 4, dx: Math.round((TILE - ancho(`d10/${id}`)) / 2) + j * 2 }); break; }
      case 'p': pon(h % 2 ? 'pino' : 'pino1', x, y, true, { oy: 4 }); break;
      case 's': pon(`salvia${h % 2}`, x, y, true, { oy: 2, dx: Math.round((TILE - ancho('d10/salvia0')) / 2) + j * 2 }); break;
      case 'M': pon(`roca${h % 3}`, x, y, true, { oy: 2 }); break;
      case 'f': {
        if (x === 7 && y === 21 && v.sacrificio) { pon('cartel_cuarentena', x, y, true, { oy: 2 }); b.uso(x, y, 'cartel_cuarentena'); break; }
        const vert = (valla(at(x, y - 1)) || valla(at(x, y + 1))) && !valla(at(x - 1, y)) && !valla(at(x + 1, y));
        pon(vert ? 'valla_v' : 'valla_h', x, y, true, { oy: 2 });
        break;
      }
      case 'K': {
        if (at(x - 1, y) !== 'K') pon('cancela', x, y, false, { w: 4, dx: 0, oy: 4, base: y + 0.95 });
        if (at(x - 1, y) !== 'K' || at(x + 1, y) !== 'K') b.bloquear(x, y);
        break;
      }
      case 'X': {
        if (!v.vallaPrado) break;
        const cartel = y === 5;
        pon(cartel ? 'valla_capitolio_cartel' : 'valla_capitolio', x, y, true, { oy: 2 });
        b.uso(x, y, 'cartel_pasto');
        break;
      }
      case 'H': {
        b.bloquear(x, y);
        if (at(x + 4, y) === 'H' && at(x - 1, y) !== 'H' && at(x, y - 1) !== 'H') pon('puerta_muralla', x, y, false, { w: 6, h: 2, dx: 0, base: y + 1.95 });
        break;
      }
      case 'v': {
        if (corral(x, y) && v.sacrificio) break;
        pon(`vaca${h % 4}`, x, y, true, { oy: 2, dx: Math.round((TILE - ancho('d10/vaca0')) / 2) + j });
        b.uso(x, y, `vaca:${vaca++}`);
        break;
      }
      case 'E': {
        if (v.sacrificio) break;
        pon(v.vacaEnferma ? 'vaca_enferma' : 'vaca0', x, y, true, { oy: 2 });
        b.uso(x, y, v.vacaEnferma ? 'vaca_enferma' : `vaca:${vaca++}`);
        break;
      }
      case 'h': pon('heno', x, y, true, { oy: 2 }); b.uso(x, y, 'heno'); break;
      case 'c': pon('comedero', x, y, true, { oy: 2 }); b.uso(x, y, 'trabajo:forraje'); break;
      case 'a': pon('abrevadero', x, y, true, { oy: 2 }); b.uso(x, y, 'abrevadero'); break;
      case 'l': pon('farola', x, y, true, { oy: 2, luz: true }); break;
      case '*': pon(`flores${h % 2}`, x, y, true, { oy: 2 }); break;
      case 'B': pon('banco', x, y, true, { oy: 2 }); break;
      case 'q': pon('jardinera', x, y, true, { oy: 2 }); break;
      case 'O': pon('diana', x, y, true, { oy: 2 }); b.uso(x, y, 'diana'); break;
      case 'o': pon('saltos', x, y, true, { oy: 2 }); b.uso(x, y, 'saltos'); break;
      case 'S': pon('estandarte', x, y, true, { oy: 2 }); b.uso(x, y, 'estandarte'); break;
      case 'A': pon('palanca', x, y, true, { oy: 2 }); b.uso(x, y, 'aguja'); break;
      case 'Z': if (at(x - 1, y) !== 'Z') pon('tablon', x, y, true, { w: 2, oy: 4, dx: 0 }); b.uso(x, y, 'tablon'); break;
      case 'V': {
        if (at(x - 1, y) !== 'V') pon(v.verjaAbierta ? 'verja_abierta' : 'verja', x, y, false, { w: 2, oy: 4, dx: 0, base: y + 0.9 });
        b.uso(x, y, 'verja'); b.bloquear(x, y, 1, 1, v.verjaAbierta ? 0 : 1);
        break;
      }
      case 'W': b.bloquear(x, y); if (y === 13) pon('muralla', x, y, true, { oy: 0 }); break;
      case '|': case '#': b.bloquear(x, y); break;
    }
  }
  // puestos de la quesería: quien vende, detrás del mostrador
  P.puestos.forEach((p, i) => {
    pon(`puesto${i}`, p.x, p.y, false, { w: p.w, h: 2, dx: 0, base: p.y + 1.6 });
    for (let k = 0; k < p.w; k++) { b.bloquear(p.x + k, p.y + 1); b.d.mostrador.add(b.i(p.x + k, p.y + 1)); }
    b.bloquear(p.x, p.y); b.bloquear(p.x + p.w - 1, p.y);
  });
  if (v.tarima) { const t = P.puntos.tarima as number[]; b.obj('tarima', pz('tarima', () => tarima()), t[0], t[1], 6, 2, true); }
  b.d.zonasZoom.push({ x: 13, y: 14, w: 34, h: 17, z: 0.85 });
  return b.d;
}

// =================================================================================================
// DISTRITO 9
// =================================================================================================
function d9(e: Estado): MapaDef {
  const P = PLANOS.d9, v = visibleDistrito(e);
  const { b, pon } = exterior('d9', 'Distrito 9', P, 'd9', e);
  const at = (x: number, y: number) => P.plano[y]?.[x] ?? 'T';
  const valla = (c: string) => c === 'f';
  let gav = 0;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    const c = at(x, y), h = hs(x, y), j = (h >> 5) % 5 - 2;
    switch (c) {
      case 'T': {
        // borde de árboles, frutales y setos; una pieza cada dos casillas, sin tapar la vía
        b.bloquear(x, y);
        if (at(x - 1, y) === '|') break;
        const junto = at(x - 2, y) === '|' ? 22 : 0;
        if ((x + y) % 2 !== 0 && !junto) break;
        const id = h % 5 === 0 ? 'seto0' : h % 5 === 1 ? `frutal${h % 2}` : `arbol${h % 3}`;
        pon(id, x, y, true, { oy: 4 + (h >> 7) % 4, dx: Math.round((TILE - ancho(`d9/${id}`)) / 2) + j * 2 + junto });
        break;
      }
      case 'n': { const id = h % 4 === 0 ? `frutal${h % 2}` : `arbol${h % 3}`; pon(id, x, y, true, { oy: 6 + (h >> 6) % 4, dx: Math.round((TILE - ancho(`d9/${id}`)) / 2) + j * 2 }); break; }
      case 'w': b.bloquear(x, y); break;
      case 'R': {
        b.bloquear(x, y);
        if (v.roya) { pon(`trigo_roya${h % 2}`, x, y, true, { oy: 4, dx: 0 }); b.uso(x, y, 'trigo_roya'); }
        else if (v.royaQuemada) { pon('trigo_quemado', x, y, false, { oy: 4, dx: 0 }); b.uso(x, y, 'trigo_quemado'); }
        else if (v.royaSegada) { pon('trigo_segado', x, y, false, { oy: 4, dx: 0 }); b.uso(x, y, 'trigo_segado'); }
        break;
      }
      case 'Y': pon('espantapajaros', x, y, true, { oy: 2 }); b.uso(x, y, 'espantapajaros'); break;
      case 'g': pon(h % 2 ? 'gavilla' : 'gavilla1', x, y, true, { oy: 2 }); b.uso(x, y, `gavilla:${gav++}`); break;
      case 'u': pon(`girasoles${h % 2}`, x, y, true, { oy: 2, dx: Math.round((TILE - ancho('d9/girasoles0')) / 2) + j }); b.uso(x, y, 'girasoles'); break;
      case 'f': {
        const vert = (valla(at(x, y - 1)) || valla(at(x, y + 1))) && !valla(at(x - 1, y)) && !valla(at(x + 1, y));
        pon(vert ? 'valla_v' : 'valla_h', x, y, true, { oy: 2 });
        break;
      }
      case 'h': pon('heno', x, y, true, { oy: 2 }); b.uso(x, y, 'heno'); break;
      case 'x': pon('sacos', x, y, true, { oy: 2 }); break;
      case 'c': pon('carro', x, y, true, { oy: 2 }); b.uso(x, y, 'carro'); break;
      case 'P': pon('pozo', x, y, true, { oy: 2 }); b.uso(x, y, 'pozo'); break;
      case 'G': pon('monumento', x, y, true, { oy: 2 }); b.uso(x, y, 'monumento'); break;
      case 'k': if (v.sacosReparto) { pon('sacos_reparto', x, y, true, { oy: 2 }); b.uso(x, y, 'sacos_reparto'); } break;
      case 'j': if (v.deudor) { pon('cartel_deudor', x, y, true, { oy: 2 }); b.uso(x, y, 'cartel_deudor'); } break;
      case 'l': pon('farola', x, y, true, { oy: 2, luz: true }); break;
      case '*': pon(`flores${h % 2}`, x, y, true, { oy: 2 }); break;
      case 'B': pon('banco', x, y, true, { oy: 2 }); break;
      case 'q': pon('barril_flores', x, y, true, { oy: 2 }); break;
      case 'A': pon('palanca', x, y, true, { oy: 2 }); b.uso(x, y, 'aguja'); break;
      case 'Z': if (at(x - 1, y) !== 'Z') pon('tablon', x, y, true, { w: 2, oy: 4, dx: 0 }); b.uso(x, y, 'tablon'); break;
      case 'V': {
        if (at(x - 1, y) !== 'V') pon(v.verjaAbierta ? 'verja_abierta' : 'verja', x, y, false, { w: 2, oy: 4, dx: 0, base: y + 0.9 });
        b.uso(x, y, 'verja'); b.bloquear(x, y, 1, 1, v.verjaAbierta ? 0 : 1);
        break;
      }
      case '|': case '#': b.bloquear(x, y); break;
    }
  }
  // puestos del Mercado de Semillas: quien vende, detrás del mostrador
  P.puestos.forEach((p, i) => {
    pon(`puesto${i}`, p.x, p.y, false, { w: p.w, h: 2, dx: 0, base: p.y + 1.6 });
    for (let k = 0; k < p.w; k++) { b.bloquear(p.x + k, p.y + 1); b.d.mostrador.add(b.i(p.x + k, p.y + 1)); }
    b.bloquear(p.x, p.y); b.bloquear(p.x + p.w - 1, p.y);
  });
  if (v.tarima) { const t = P.puntos.tarima as number[]; b.obj('tarima', pz('tarima', () => tarima()), t[0], t[1], 6, 2, true); }
  b.d.zonasZoom.push({ x: 16, y: 13, w: 28, h: 16, z: 0.85 });
  return b.d;
}

// =================================================================================================
// INTERIORES (filas 2 y 3 de la lámina)
// =================================================================================================
/** Tamaño, columna de salida y distrito de cada interior (la puerta del exterior entra en (salida, h-2)). */
const INTERIORES: Record<string, { w: number; h: number; salida: number; grupo: string }> = {
  acogida11: { w: 10, h: 8, salida: 4, grupo: 'd11' }, casa11b: { w: 10, h: 8, salida: 4, grupo: 'd11' }, ayto11: { w: 12, h: 9, salida: 6, grupo: 'd11' },
  escuela11: { w: 12, h: 9, salida: 6, grupo: 'd11' }, clinica11: { w: 10, h: 8, salida: 4, grupo: 'd11' }, herr11: { w: 10, h: 8, salida: 4, grupo: 'd11' },
  vivero11: { w: 12, h: 9, salida: 6, grupo: 'd11' }, empaq11: { w: 14, h: 9, salida: 7, grupo: 'd11' },
  acogida10: { w: 10, h: 8, salida: 4, grupo: 'd10' }, casa10b: { w: 10, h: 8, salida: 4, grupo: 'd10' }, ayto10: { w: 12, h: 9, salida: 6, grupo: 'd10' },
  vet10: { w: 10, h: 8, salida: 4, grupo: 'd10' }, piensos10: { w: 12, h: 8, salida: 6, grupo: 'd10' }, establo10: { w: 14, h: 9, salida: 7, grupo: 'd10' },
  esquileo10: { w: 12, h: 8, salida: 6, grupo: 'd10' }, picadero10: { w: 12, h: 9, salida: 6, grupo: 'd10' },
  acogida9: { w: 10, h: 8, salida: 4, grupo: 'd9' }, casa9b: { w: 10, h: 8, salida: 4, grupo: 'd9' }, ayto9: { w: 12, h: 9, salida: 6, grupo: 'd9' },
  coop9: { w: 12, h: 8, salida: 6, grupo: 'd9' }, pan9: { w: 10, h: 8, salida: 4, grupo: 'd9' }, semillas9: { w: 10, h: 8, salida: 4, grupo: 'd9' },
  granero9: { w: 14, h: 9, salida: 7, grupo: 'd9' }, molino9: { w: 12, h: 8, salida: 6, grupo: 'd9' },
};

/** Sala con pared del fondo de 2 casillas, muros y salida abajo hacia la puerta de su edificio. */
function sala(id: string, nombre: string, pared: string, suelo: string, ventanas: number[], ventana?: string) {
  const s = INTERIORES[id], G = s.grupo, P = PLANOS[G];
  const ed = P.edificios.find((x) => x.a === id || (id.startsWith('ayto') && x.id === 'ayto'))!;
  const b = new Constructor(id, nombre, s.w, s.h, false, 'madera');
  b.d.interior = { pared: pared as `${string}/${string}`, ventanas, suelo, ventana: ventana ?? `${G}/in_ventana` };
  b.bloquear(0, 0, s.w, 2); b.bloquear(0, 0, 1, s.h); b.bloquear(s.w - 1, 0, 1, s.h); b.bloquear(0, s.h - 1, s.w, 1);
  b.puerta(s.salida, s.h - 1, { mapa: G, x: ed.x + ed.puerta, y: ed.y + ed.h, dir: 'down' });
  /** Mueble de la lámina: huella (x, y, w, h) y desplazamientos finos; «pared» = colgado del fondo. */
  const m = (pieza: string, x: number, y: number, w = 1, h = 1, o: { solido?: boolean; dx?: number; oy?: number; base?: number | 'suelo' } = {}) => {
    const id = `${G}/in_${pieza}`;
    b.obj(`${pieza}_${x}_${y}`, vacia, x, y, w, h, o.solido ?? true, {
      lienzo: lamina(id, h, o.oy ?? 0), dx: o.dx ?? Math.round((w * TILE - ancho(id)) / 2), luces: luces(id),
      ...(o.base !== undefined ? { base: o.base } : {}),
    });
  };
  /** Colgado en la pared del fondo (fila 1), sin bloquear más de lo que ya bloquea la pared. */
  const colgar = (pieza: string, x: number, w = 1, oy = -14) => m(pieza, x, 1, w, 1, { solido: false, base: 1.9, oy });
  return { b, m, colgar };
}

function interior(id: string): MapaDef | null {
  switch (id) {
    case 'acogida11': {
      const { b, m, colgar } = sala(id, 'Casa de acogida', 'd11/adobe', 'd11/in_suelo_tablas', [6]);
      m('cama_verde', 1, 2, 1, 2); b.uso(1, 2, 'cama').uso(1, 3, 'cama');
      m('alfombra', 3, 4, 3, 2, { solido: false, base: 'suelo', oy: 4 });
      m('estanteria', 8, 2, 1, 1, { oy: -2 });
      m('mesa', 5, 3, 2, 1); m('planta', 8, 5); m('arcon', 1, 5);
      colgar('mapa', 3, 2); colgar('farol', 8, 1, -20);
      b.punto('acogida_mesa', 6, 4, 'up');
      return b.d;
    }
    case 'casa11b': {
      const { b, m, colgar } = sala(id, 'Casa de la hamaca', 'd11/adobe', 'd11/in_suelo_piedra', [6]);
      m('cama_rosa', 1, 2, 2, 2);
      m('hamaca', 4, 2, 3, 1, { oy: -6 });
      m('mesa_naranjas', 5, 4, 2, 1); m('planta', 8, 3); m('arcon', 8, 5);
      colgar('sombrero', 3); colgar('farol', 8, 1, -20);
      b.punto('casa11b_1', 7, 5, 'left');
      return b.d;
    }
    case 'ayto11': {
      const { b, m, colgar } = sala(id, 'Ayuntamiento', 'd11/adobe', 'd11/in_suelo_barro', [2, 9]);
      colgar('tablero_huertos', 4, 4, -18);
      m('escritorio', 4, 3, 4, 1); for (let x = 4; x < 8; x++) b.d.mostrador.add(b.i(x, 3));
      m('estanteria', 1, 2); m('estanteria', 10, 2);
      m('planta', 1, 6); m('planta', 10, 6); colgar('lista', 9, 1, -12);
      m('alfombra', 5, 5, 3, 2, { solido: false, base: 'suelo', oy: 4 });
      b.punto('ayto_mesa', 6, 2, 'down');
      return b.d;
    }
    case 'escuela11': {
      const { b, m, colgar } = sala(id, 'Escuela', 'd11/adobe', 'd11/in_suelo_barro', [1, 10]);
      colgar('pizarra_arbol', 4, 4, -18);
      m('estanteria', 10, 2); m('estanteria', 1, 2);
      for (const [x, y] of [[2, 4], [6, 4], [2, 6], [6, 6]]) m('banco_escuela', x, y, 3, 1);
      colgar('farol', 9, 1, -20);
      b.punto('escuela_pizarra', 4, 2, 'down');
      b.punto('escuela_1', 3, 3, 'up').punto('escuela_2', 7, 3, 'up').punto('escuela_3', 4, 5, 'up');
      return b.d;
    }
    case 'clinica11': {
      const { b, m, colgar } = sala(id, 'Enfermería', 'd11/adobe', 'd11/in_suelo_piedra', [1]);
      colgar('cruz', 4, 2, -16);
      m('mesa_enfermera', 2, 3, 3, 1); for (let x = 2; x < 5; x++) b.d.mostrador.add(b.i(x, 3));
      m('cortina', 6, 2, 1, 1, { solido: false, base: 2.5, oy: -8 });
      m('camilla', 7, 2, 2, 2); m('estante_tarros', 1, 2); m('planta', 8, 5);
      b.punto('clinica11_mostrador', 3, 2, 'down').punto('clinica11_camilla', 7, 4, 'up');
      return b.d;
    }
    case 'herr11': {
      const { b, m, colgar } = sala(id, 'Herramientas y semillas', 'd11/tablas', 'd11/in_suelo_tablas', []);
      colgar('estante_latas', 1, 3, -16); colgar('herramientas', 5, 3, -16); colgar('farol', 4, 1, -20);
      m('mostrador', 1, 4, 5, 1); for (let x = 1; x < 6; x++) b.d.mostrador.add(b.i(x, 4));
      m('sacos', 7, 2); m('sacos', 8, 5); m('planta', 1, 6); m('macetas', 8, 3);
      b.punto('herr_mostrador', 3, 3, 'down');
      return b.d;
    }
    case 'vivero11': {
      const { b, m, colgar } = sala(id, 'Vivero', 'd11/cristal', 'd11/in_suelo_ladrillo', []);
      colgar('letrero_brote', 5, 2, -12);
      for (const [x, y] of [[1, 2], [1, 5], [8, 2], [8, 5]]) m('mesa_plantones', x, y, 3, 1);
      m('mesa_plantones', 4, 4, 3, 1); for (let x = 4; x < 7; x++) b.d.mostrador.add(b.i(x, 4));
      m('macetas', 10, 7); m('macetas', 1, 7);
      b.punto('vivero_mostrador', 5, 3, 'down');
      return b.d;
    }
    case 'empaq11': {
      const { b, m, colgar } = sala(id, 'Empaquetadora', 'd11/tablas', 'd11/in_suelo_tablas', [3, 10]);
      m('cinta', 2, 4, 9, 1); for (let x = 2; x < 11; x++) b.uso(x, 4, 'trabajo:empaquetar');
      for (const [x, y] of [[1, 2], [12, 2], [12, 6], [1, 6]]) m('cajas', x, y);
      colgar('farol', 6, 1, -20); colgar('farol', 9, 1, -20);
      b.punto('empaq_jefe', 11, 6, 'left').punto('empaq_1', 4, 3, 'down').punto('empaq_2', 7, 3, 'down').punto('empaq_3', 9, 3, 'down');
      return b.d;
    }
    // ---------------------------------------------------------------- Distrito 10
    case 'acogida10': {
      const { b, m, colgar } = sala(id, 'Casa de acogida', 'd10/vigas', 'd10/in_suelo_tablas', [6]);
      m('cama_azul', 1, 2, 1, 2); b.uso(1, 2, 'cama').uso(1, 3, 'cama');
      m('alfombra_toro', 3, 4, 3, 2, { solido: false, base: 'suelo', oy: 4 });
      m('estanteria', 8, 2, 1, 1, { oy: -2 }); m('comoda', 2, 2, 1, 1);
      m('mesa_queso', 5, 3, 2, 1); m('planta', 8, 5); m('arcon', 1, 5);
      colgar('estandarte', 4, 1, -10); colgar('lampara', 7, 1, -22);
      b.punto('acogida_mesa', 6, 4, 'up');
      return b.d;
    }
    case 'casa10b': {
      const { b, m, colgar } = sala(id, 'Casa del quesero', 'd10/vigas', 'd10/in_suelo_tablas', [2]);
      m('cama_azul', 8, 2, 1, 2); m('mesa_queso', 4, 4, 2, 1); m('comoda', 1, 2); m('planta', 1, 5); m('arcon', 8, 5); m('barril', 6, 2);
      colgar('estandarte', 5, 1, -10); colgar('farol', 4, 1, -20);
      b.punto('casa10b_1', 6, 5, 'left');
      return b.d;
    }
    case 'ayto10': {
      const { b, m, colgar } = sala(id, 'Ayuntamiento', 'd10/sillar', 'd10/in_suelo_losas', [2, 9], 'd10/in_ventana_arco');
      colgar('estandarte', 4, 1, -10); colgar('estandarte', 7, 1, -10);
      m('escritorio', 4, 3, 4, 1); for (let x = 4; x < 8; x++) b.d.mostrador.add(b.i(x, 3));
      m('farola', 3, 3); m('farola', 8, 3); m('maceta_flores', 1, 3); m('maceta_flores', 10, 3);
      m('alfombra_azul', 5, 4, 2, 4, { solido: false, base: 'suelo', oy: 0 });
      m('archivo', 10, 2, 1, 1, { oy: -2 }); b.uso(10, 2, 'archivo'); m('estanteria', 1, 2, 1, 1, { oy: -2 });
      b.punto('ayto_mesa', 6, 2, 'down');
      return b.d;
    }
    case 'vet10': {
      const { b, m, colgar } = sala(id, 'Veterinario', 'd10/vigas', 'd10/in_suelo_losas', [1]);
      colgar('cartel_huella', 4, 1, -14); colgar('estante_med', 7, 1, -14); colgar('lampara', 5, 1, -22);
      m('armario', 8, 2, 1, 2); m('mesa_vaca', 3, 4, 3, 2); b.uso(4, 4, 'mesa_vaca');
      m('mesa_vet', 1, 3); for (const x of [1]) b.d.mostrador.add(b.i(x, 3)); m('planta', 8, 6);
      b.punto('vet_mostrador', 2, 3, 'down');
      return b.d;
    }
    case 'piensos10': {
      const { b, m, colgar } = sala(id, 'Almacén de piensos', 'd10/vigas', 'd10/in_suelo_losas', []);
      colgar('estante_tarros', 1, 2, -16); colgar('estante_tarros', 8, 2, -16); colgar('farol', 5, 1, -20);
      m('mostrador', 3, 4, 4, 1); for (let x = 3; x < 7; x++) b.d.mostrador.add(b.i(x, 4));
      m('sacos', 1, 5, 2, 1); m('caja_heno', 9, 5); m('heno', 9, 2, 2, 1); m('barril', 10, 6); m('sacos', 8, 6, 2, 1);
      b.punto('piensos_mostrador', 5, 3, 'down');
      return b.d;
    }
    case 'establo10': {
      const { b, m, colgar } = sala(id, 'Establo', 'd10/tablas', 'd10/in_suelo_paja', []);
      for (const x of [1, 5, 9]) { m('pesebre', x, 2, 3, 2); for (let k = 0; k < 3; k++) b.uso(x + k, 3, 'trabajo:forraje'); }
      for (const x of [4, 8, 12]) m('separador', x, 2, 1, 2);
      m('heno', 1, 6, 2, 1); m('cubo', 12, 6); m('horca', 12, 5, 1, 1, { solido: true });
      colgar('farol', 3, 1, -20); colgar('farol', 10, 1, -20);
      b.punto('establo_jefe', 7, 6, 'up').punto('establo_1', 3, 5, 'up').punto('establo_2', 10, 5, 'up').punto('establo_3', 5, 7, 'right');
      return b.d;
    }
    case 'esquileo10': {
      const { b, m, colgar } = sala(id, 'Granero de lana', 'd10/tablas', 'd10/in_suelo_paja', []);
      colgar('herraduras', 2, 2, -14); colgar('farol', 6, 1, -20); colgar('cuerdas', 8, 2, -14);
      m('lana', 1, 3); m('lana', 10, 3); m('lana', 10, 6);
      m('mesa_esquileo', 5, 3, 2, 1); b.uso(5, 3, 'trabajo:esquileo').uso(6, 3, 'trabajo:esquileo');
      m('sacos_lana', 8, 5); m('cajas', 1, 6);
      b.punto('esquileo_jefe', 6, 2, 'down').punto('esquileo_1', 3, 5, 'up').punto('esquileo_2', 8, 4, 'left');
      return b.d;
    }
    case 'picadero10': {
      const { b, m, colgar } = sala(id, 'Picadero', 'd10/tablas', 'd10/in_suelo_arena', []);
      colgar('estandarte', 2, 1, -10); colgar('cuerdas', 5, 2, -14);
      m('diana', 9, 2); m('diana', 10, 2); m('heno', 1, 3, 2, 1); m('heno', 1, 6, 2, 1); m('heno', 9, 7, 2, 1);
      m('saltos', 4, 5); m('saltos', 7, 4); m('saltos', 6, 7);
      b.punto('picadero_1', 6, 5, 'up');
      return b.d;
    }
    // ---------------------------------------------------------------- Distrito 9
    case 'acogida9': {
      const { b, m, colgar } = sala(id, 'Casa de acogida', 'd9/tablas', 'd9/in_suelo_tablas', [6]);
      m('cama', 1, 2, 1, 2); b.uso(1, 2, 'cama').uso(1, 3, 'cama');
      m('alfombra', 3, 4, 3, 2, { solido: false, base: 'suelo', oy: 4 });
      m('estufa', 8, 2, 1, 1, { oy: -2 }); m('mesa', 5, 3, 2, 1); m('silla', 4, 3); m('planta', 8, 5); m('cesta_trigo', 1, 5);
      colgar('cuadro', 3, 1, -14); colgar('farol', 7, 1, -20);
      b.punto('acogida_mesa', 6, 4, 'up');
      return b.d;
    }
    case 'casa9b': {
      const { b, m, colgar } = sala(id, 'Casa de la familia Espiga', 'd9/tablas', 'd9/in_suelo_tablas', [4]);
      m('cama', 1, 2, 1, 2); m('estufa', 8, 2, 1, 1, { oy: -2 }); m('mesa_libro', 6, 4, 2, 1); m('silla', 5, 4);
      m('alfombra', 2, 4, 3, 2, { solido: false, base: 'suelo', oy: 4 }); m('planta', 8, 5); m('cesta_trigo', 1, 5);
      colgar('estanteria', 2, 1, -10); colgar('farol', 6, 1, -20);
      b.punto('casa9b_1', 7, 5, 'left');
      return b.d;
    }
    case 'ayto9': {
      const { b, m, colgar } = sala(id, 'Salón Cívico', 'd9/salon', 'd9/in_suelo_tablas', [2, 9], 'd9/in_ventana_arco');
      colgar('estandarte', 5, 2, -8);
      m('escritorio', 4, 3, 4, 1); for (let x = 4; x < 8; x++) b.d.mostrador.add(b.i(x, 3));
      m('planta', 1, 3); m('planta', 10, 3); m('estanteria', 1, 2, 1, 1, { oy: -2 }); m('estanteria', 10, 2, 1, 1, { oy: -2 });
      for (const y of [5, 6]) { m('bancos', 1, y, 3, 1); m('bancos', 8, y, 3, 1); }
      m('alfombra_verde', 5, 4, 2, 4, { solido: false, base: 'suelo', oy: 0 });
      b.punto('ayto_mesa', 6, 2, 'down');
      return b.d;
    }
    case 'coop9': {
      const { b, m, colgar } = sala(id, 'Cooperativa de Granos', 'd9/salon', 'd9/in_suelo_tablas', [3]);
      colgar('cuadro', 5, 2, -12); colgar('lampara', 8, 1, -22);
      m('estante_tarros', 1, 2, 2, 1, { oy: -2 }); m('estante_tarros', 9, 2, 2, 1, { oy: -2 });
      m('mostrador', 4, 4, 4, 1); for (let x = 4; x < 8; x++) b.d.mostrador.add(b.i(x, 4));
      m('balanza', 7, 3, 1, 1, { solido: true });
      m('bascula', 10, 5); b.uso(10, 5, 'bascula'); m('sacos', 1, 6, 2, 1); m('saco_harina', 9, 6); m('planta', 1, 4);
      b.punto('coop_mesa', 5, 3, 'down');
      return b.d;
    }
    case 'pan9': {
      const { b, m, colgar } = sala(id, 'Pan y Cereales', 'd9/tablas', 'd9/in_suelo_tablas', []);
      colgar('estante_pan', 1, 2, -14); colgar('estante_pan', 6, 2, -14); colgar('farol', 5, 1, -20);
      m('mostrador_pan', 2, 4, 4, 1); for (let x = 2; x < 6; x++) b.d.mostrador.add(b.i(x, 4));
      m('mesa_pan', 6, 5, 2, 1); m('barril_harina', 8, 3); m('sacos', 1, 6, 2, 1); m('cesta_trigo', 8, 6);
      b.punto('pan_mostrador', 4, 3, 'down');
      return b.d;
    }
    case 'semillas9': {
      const { b, m, colgar } = sala(id, 'Semillas', 'd9/tablas', 'd9/in_suelo_tablas', []);
      colgar('estante_semillas', 1, 2, -14); colgar('estante_semillas', 6, 2, -14); colgar('farol', 5, 1, -20);
      m('mostrador_semillas', 2, 4, 4, 1); for (let x = 2; x < 6; x++) b.d.mostrador.add(b.i(x, 4));
      m('sacos', 7, 5, 2, 1); m('barril', 8, 3); m('cesta_trigo', 1, 6); m('planta', 8, 6);
      b.punto('semillas_mostrador', 4, 3, 'down');
      return b.d;
    }
    case 'granero9': {
      const { b, m, colgar } = sala(id, 'Granero', 'd9/tablas', 'd9/in_suelo_paja', []);
      m('trilladora', 4, 2, 4, 2); for (let x = 4; x < 8; x++) b.uso(x, 3, 'trabajo:trilla');
      m('grano', 8, 3, 2, 1); m('heno', 1, 2, 2, 1); m('heno', 11, 2, 2, 1); m('sacos', 11, 6, 2, 1); m('horca', 10, 4);
      colgar('estandarte', 9, 1, -8); colgar('farol', 3, 1, -20); colgar('farol', 11, 1, -20);
      b.punto('granero_jefe', 7, 5, 'up').punto('granero_1', 3, 5, 'up').punto('granero_2', 9, 5, 'left').punto('granero_3', 5, 7, 'right');
      return b.d;
    }
    case 'molino9': {
      const { b, m, colgar } = sala(id, 'Molino', 'd9/piedra', 'd9/in_suelo_losas', [2]);
      m('muela', 4, 2, 3, 2); b.uso(5, 3, 'muela').uso(4, 3, 'muela').uso(6, 3, 'muela');
      colgar('engranaje', 8, 2, -12); colgar('farol', 3, 1, -20);
      m('barril_harina', 1, 3); m('saco_harina', 1, 5); m('saco_harina', 10, 5); m('sacos', 9, 3, 2, 1); m('cajas', 10, 6);
      b.punto('molino_jefe', 7, 4, 'left').punto('molino_1', 3, 5, 'up').punto('molino_2', 8, 6, 'up');
      return b.d;
    }
  }
  return null;
}

/** Mapa (exterior o interior) de un distrito que no es el 12; null si el id no es de ninguno. */
export function construirMapaDistrito(id: string, e: Estado): MapaDef | null {
  if (id === 'd11') return d11(e);
  if (id === 'd10') return d10(e);
  if (id === 'd9') return d9(e);
  return interior(id);
}
