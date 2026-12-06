// Convierte la arena simulada (rejilla de celdas) en un mapa dibujable.
import { Constructor, MapaDef } from './mapa';
import type { Pieza } from '../art/plaza';
import { arbol, roca } from '../art/plaza';
import { arbusto, bayas, arcon, suministro } from '../art/arena';
import { AW, AH, idx, type Arena } from '../game/arena';

const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };

export function construirArena(a: Arena): MapaDef {
  const b = new Constructor('arena', 'La arena', AW, AH, true, 'bosque');
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const c = a.mapa[idx(x, y)];
    const v = (x * 7 + y * 13) % 4;
    if (c === 'agua') { b.suelo(x, y, 1, 1, 'agua'); b.bloquear(x, y); }
    else if (c === 'tierra') b.suelo(x, y, 1, 1, 'tierra');
    else if (c === 'hierba' && (x * 3 + y * 5) % 11 === 0) b.suelo(x, y, 1, 1, 'pradera');
    if (c === 'arbol') b.obj(`a_arbol_${v}`, pz(`a_arbol_${v}`, () => arbol(70 + v, v % 2 ? 'oscuro' : 'olivo')), x, y, 1, 1, true, { dx: -28 });
    if (c === 'roca') b.obj(`a_roca_${v}`, pz(`a_roca_${v}`, () => roca(90 + v)), x, y, 1, 1, true);
    if (c === 'arbusto') b.obj(`a_arbusto_${v}`, pz(`a_arbusto_${v}`, () => arbusto(v)), x, y, 1, 1, false, { base: y + 0.95, dx: -2 });
    if (c === 'bayas') { b.obj(`a_bayas_${v}`, pz(`a_bayas_${v}`, () => bayas(v)), x, y, 1, 1, true, { dx: -2 }); b.uso(x, y, 'bayas'); }
  }
  const cx = AW >> 1, cy = AH >> 1;
  b.obj('arcon', pz('arcon', arcon), cx - 1, cy, 2, 1, true);
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) if (a.mapa[idx(x, y)] === 'agua') b.uso(x, y, 'agua');
  b.d.suelo.forEach((s, i) => { if (s === 'bosque') b.d.suelo[i] = 'hierba'; });
  return b.d;
}

export function piezaSuministro(o: string) { return pz(`sum_${o}`, () => suministro(o))(); }
