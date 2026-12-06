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
import { construirDistrito09 } from './distrito09';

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

const SUELO: Record<string, Suelo> = { ':': 'tierra', '=': 'adoquin', '_': 'losa', '~': 'agua', w: 'tierra', p: 'losa', b: 'madera', '|': 'grava' };

/** Lo que se ve distinto en el 11 según el conflicto (ver capitulos.visibleDistrito). */
export const visibleD11 = visibleDistrito;

function exterior(id: string, nombre: string, P: Plano, grupo: string, e: Estado): { b: Constructor; pon: (pieza: string, x: number, y: number, solido: boolean, o?: { oy?: number; dx?: number; w?: number; h?: number; base?: number | 'suelo'; luz?: boolean }) => void } {
  const b = new Constructor(id, nombre, P.w, P.h, true, 'hierba');
  b.d.fondo = `${grupo}/suelo`;
  const A = (k: string) => `${grupo}/${k}`;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const s = SUELO[P.plano[y][x]]; if (s) b.suelo(x, y, 1, 1, s); }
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
// INTERIORES (filas 2 y 3 de la lámina)
// =================================================================================================
/** Tamaño y columna de salida de cada interior (la puerta del exterior entra en (salida, h-2)). */
const INTERIORES: Record<string, { w: number; h: number; salida: number }> = {
  acogida11: { w: 10, h: 8, salida: 4 }, casa11b: { w: 10, h: 8, salida: 4 }, ayto11: { w: 12, h: 9, salida: 6 },
  escuela11: { w: 12, h: 9, salida: 6 }, clinica11: { w: 10, h: 8, salida: 4 }, herr11: { w: 10, h: 8, salida: 4 },
  vivero11: { w: 12, h: 9, salida: 6 }, empaq11: { w: 14, h: 9, salida: 7 },
};

/** Sala con pared del fondo de 2 casillas, muros y salida abajo hacia la puerta de su edificio. */
function sala(id: string, nombre: string, pared: string, suelo: string, ventanas: number[]) {
  const s = INTERIORES[id], P = D11 as Plano;
  const ed = P.edificios.find((x) => x.a === id || (id === 'ayto11' && x.id === 'ayto'))!;
  const b = new Constructor(id, nombre, s.w, s.h, false, 'madera');
  b.d.interior = { pared: pared as `${string}/${string}`, ventanas, suelo, ventana: 'd11/in_ventana' };
  b.bloquear(0, 0, s.w, 2); b.bloquear(0, 0, 1, s.h); b.bloquear(s.w - 1, 0, 1, s.h); b.bloquear(0, s.h - 1, s.w, 1);
  b.puerta(s.salida, s.h - 1, { mapa: 'd11', x: ed.x + ed.puerta, y: ed.y + ed.h, dir: 'down' });
  /** Mueble de la lámina: huella (x, y, w, h) y desplazamientos finos; «pared» = colgado del fondo. */
  const m = (pieza: string, x: number, y: number, w = 1, h = 1, o: { solido?: boolean; dx?: number; oy?: number; base?: number | 'suelo' } = {}) => {
    const id = `d11/in_${pieza}`;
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
  }
  return null;
}

/** Mapa (exterior o interior) de un distrito que no es el 12; null si el id no es de ninguno. */
export function construirMapaDistrito(id: string, e: Estado): MapaDef | null {
  if (id === 'd11') return d11(e);
  return interior(id) ?? construirDistrito09(id, e);
}
