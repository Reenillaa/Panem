// Aspecto de los vecinos del 12 a partir de las bases dibujadas (A1, rubio, melena):
// rampas de color sacadas de la gama de las láminas (tonos apagados, carbón, tierra, petróleo).
import { Rng } from '../core/rng';
import type { Aspecto } from '../engine/recolor';

export type Base = 'a1' | 'rubio' | 'melena';

export const PELO: Record<string, string[]> = {
  castano: ['#2c1d1a', '#3d2822', '#4f342a', '#664434', '#7d5640'],
  negro: ['#17131a', '#211b24', '#2d2530', '#3b313d', '#4a3f4a'],
  rubio: ['#7a5a3a', '#a07a4c', '#c49c64', '#dcbb80', '#ecd49c'],
  ceniza: ['#5c564e', '#77706a', '#928b82', '#aea79c', '#c8c2b6'],
  canoso: ['#6e6a66', '#8e8a85', '#aaa6a0', '#c6c2bb', '#dedad2'],
  cobrizo: ['#4a2418', '#6a3420', '#88462a', '#a65c36', '#c07848'],
};
export const PIEL: Record<string, string[]> = {
  clara: ['#b0705a', '#d0907a', '#e8b096', '#f4c8aa', '#fbdcc2'],
  media: ['#9a5e46', '#bb7b5c', '#d49a76', '#e6b48e', '#f0c8a4'],
  morena: ['#6e3e2c', '#8a5238', '#a66a48', '#bf825a', '#d29c72'],
  oscura: ['#432419', '#5a3222', '#71402c', '#8a5238', '#a36848'],
};
export const TELA: Record<string, string[]> = {
  petroleo: ['#1f2a28', '#2c3b37', '#3c4d47', '#4f625a', '#647a70'],
  azul: ['#1e2634', '#2b3648', '#3b4a60', '#4e6079', '#657893'],
  marron: ['#2a1d17', '#3b2a20', '#4e382a', '#644836', '#7c5c46'],
  carbon: ['#1c1b1e', '#28272b', '#36353a', '#47464c', '#5a5960'],
  crema: ['#6e5c44', '#8e7a5c', '#ad9874', '#c8b28c', '#dccaa4'],
  mostaza: ['#4a3a1a', '#664f24', '#82662e', '#9c7e3c', '#b4964e'],
  granate: ['#2e1416', '#42201f', '#58302a', '#6e4036', '#865244'],
  gris: ['#34322f', '#47443f', '#5b5751', '#706b63', '#878177'],
  oliva: ['#2a2c1e', '#3a3d28', '#4b4f33', '#5e623f', '#73784e'],
  verde: ['#1c2a1c', '#28402a', '#36573a', '#4a704a', '#62895c'],
  tierra: ['#3a2416', '#55341e', '#714628', '#8c5a34', '#a87244'],
};

export interface Vecino { base: Base; aspecto: Aspecto; desc: string; }

/** Aspecto con semilla: misma semilla → mismo vecino. */
export function vecinoAleatorio(rng: Rng, opts: { mayor?: boolean; minero?: boolean; telas?: string[] } = {}): Vecino {
  const base = rng.pick<Base>(['a1', 'rubio', 'melena']);
  const pelo = opts.mayor ? rng.pick(['canoso', 'ceniza']) : rng.pick(Object.keys(PELO).filter((k) => k !== 'canoso'));
  const piel = rng.pick(Object.keys(PIEL));
  const telas = Object.keys(TELA).filter((t) => t !== 'verde' && t !== 'tierra');
  const chaqueta = opts.minero ? rng.pick(['carbon', 'gris', 'marron']) : rng.pick(opts.telas ?? telas);
  const bufanda = rng.pick(telas.filter((t) => t !== chaqueta));
  const pantalon = rng.pick(['marron', 'carbon', 'gris', 'oliva', 'azul']);
  return {
    base,
    aspecto: {
      pelo: PELO[pelo], piel: PIEL[piel], chaqueta: TELA[chaqueta], bufanda: TELA[bufanda],
      camisa: TELA[rng.pick(['marron', 'carbon', 'crema', 'gris'])], pantalon: TELA[pantalon], botas: TELA[rng.pick(['marron', 'carbon'])],
    },
    desc: `${base} · pelo ${pelo} · piel ${piel} · chaqueta ${chaqueta}`,
  };
}
