// La Arena del bosque como mapa dibujable: suelo de una pieza (arte/arena/suelo) y, encima, lo que tiene
// altura (árboles, pinos, abedules, juncos, rocas, menhires, faroles, puestos y la cornucopia), todo con el
// aspecto de ARENA-bosque.png. La rejilla viene del plano compartido con la simulación (src/game/arena.ts).
import { Constructor, MapaDef } from './mapa';
import type { Pieza } from '../art/plaza';
import { arbol, roca } from '../art/plaza';
import { arbusto, bayas, arcon, suministro } from '../art/arena';
import { Raster } from '../art/raster';
import { arte, metaArte } from '../engine/arte';
import { TILE } from '../art/d12';
import { AW, AH, idx, plano, pisable, type Arena } from '../game/arena';

const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };
const vacia = (): Pieza => ({ r: new Raster(1, 1), oy: 0 });

/** Pieza de la lámina con el pie en el borde de abajo de su huella (alto casillas) y un ajuste fino. */
const lamina = (id: string, alto: number, extraOy = 0) => () => {
  const i = arte(`arena/${id}`); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy: alto * TILE - i.height + extraOy };
};
const ancho = (id: string) => metaArte(`arena/${id}`)?.w ?? TILE;
const h = (x: number, y: number, n: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % n;
const hs = (x: number, y: number) => (((x * 2654435761) ^ (y * 40503)) >>> 0);

export function construirArena(a: Arena): MapaDef {
  const b = new Constructor('arena', 'La arena', AW, AH, true, 'hierba');
  b.d.fondo = 'arena/suelo';
  const pon = (id: string, x: number, y: number, solido: boolean, extraOy = 0, dx?: number, w = 1, hh = 1, extra: Record<string, unknown> = {}) => {
    const key = `${id}:${extraOy}`;
    b.obj(key, vacia, x, y, w, hh, solido, { lienzo: lamina(id, hh, extraOy), dx: dx ?? Math.round((w * TILE - ancho(id)) / 2), ...extra });
  };
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const c = plano(x, y), v = hs(x, y), j = (v >> 4) % 7 - 3;
    const celda = a.mapa[idx(x, y)];
    if (!pisable(celda)) b.bloquear(x, y);
    switch (c) {
      case 'T': {
        // copas verdes casi siempre; amarillas y naranjas salpicadas, como en la lámina (más al oeste y en los bordes)
        const k = v % 23;
        const id = k === 0 || (k < 3 && (x < 16 || y > 30)) ? 'arbol_naranja' : k === 1 && x > 14 ? 'arbol_naranja2' : k < 5 ? 'arbol_amarillo' : `arbol${v % 4}`;
        pon(id, x, y, true, 8 + (v >> 7) % 5, Math.round((TILE - ancho(id)) / 2) + j * 2); break;
      }
      case 'P': pon(`pino${v % 3}`, x, y, true, 6 + (v >> 6) % 4, Math.round((TILE - ancho(`pino${v % 3}`)) / 2) + j); break;
      case 'B': pon(v % 5 === 0 ? 'arbol_amarillo' : `abedul${v % 2}`, x, y, true, 6, Math.round((TILE - ancho('abedul0')) / 2) + j); break;
      case 'o': pon(`roca${v % 3}`, x, y, true, 2); break;
      case 'b': pon(`arbusto${v % 2}`, x, y, false, 2, undefined, 1, 1, { base: y + 0.9 }); break;
      case '*': pon(celda === 'bayas' ? `bayas${v % 2}` : `arbusto${v % 2}`, x, y, true, 2); if (celda === 'bayas') b.uso(x, y, 'bayas'); break;
      case 'j': pon(`juncos${v % 3}`, x, y, false, 4, Math.round((TILE - 32) / 2) + j * 2, 1, 1, { base: y + 0.95 }); break;
      case 'R': pon(`menhir${v % 2}`, x, y, true, 2); break;
      case 'L': case 'l': pon('farol', x, y, true, 0, undefined, 1, 1, { luces: metaArte('arena/farol')?.luces }); break;
      case 'F': if (plano(x - 1, y) !== 'F') pon('jardinera', x, y, true, 2, 0, 2, 1); break;
      case 'S': if (plano(x - 1, y) !== 'S' && plano(x, y - 1) !== 'S') pon(x < 32 ? 'puesto0' : 'puesto1', x, y, true, 0, 0, 4, 2); break;
      case 'C': if (plano(x - 1, y) !== 'C' && plano(x, y - 1) !== 'C') pon('cornucopia', x, y, true, 0, 0, 7, 3); break;
      case 'c': b.uso(x, y, 'cueva'); break;
    }
    if (celda === 'agua') b.uso(x, y, 'agua');
  }
  // sin arte (por ejemplo, sin red): lo procedural de antes
  if (!arte('arena/suelo')) {
    for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
      const c = a.mapa[idx(x, y)], k = h(x, y, 4);
      if (c === 'agua') b.suelo(x, y, 1, 1, 'agua'); else if (c === 'camino') b.suelo(x, y, 1, 1, 'tierra');
      if (c === 'arbol') b.obj(`a_arbol_${k}`, pz(`a_arbol_${k}`, () => arbol(70 + k, k % 2 ? 'oscuro' : 'olivo')), x, y, 1, 1, true, { dx: -28 });
      if (c === 'roca') b.obj(`a_roca_${k}`, pz(`a_roca_${k}`, () => roca(90 + k)), x, y, 1, 1, true);
      if (c === 'arbusto') b.obj(`a_arbusto_${k}`, pz(`a_arbusto_${k}`, () => arbusto(k)), x, y, 1, 1, false, { base: y + 0.95, dx: -2 });
      if (c === 'bayas') b.obj(`a_bayas_${k}`, pz(`a_bayas_${k}`, () => bayas(k)), x, y, 1, 1, true, { dx: -2 });
      if (c === 'arcon' && plano(x - 1, y) !== 'C' && plano(x, y - 1) !== 'C' && plano(x, y) === 'C') b.obj('arcon', pz('arcon', arcon), x, y, 2, 1, true);
    }
    b.d.objetos = b.d.objetos.filter((o) => !o.lienzo);
  }
  return b.d;
}

export function piezaSuministro(o: string) { return pz(`sum_${o}`, () => suministro(o))(); }
