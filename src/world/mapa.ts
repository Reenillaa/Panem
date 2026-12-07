// Definición de mapas: suelo por casilla, objetos con huella, puertas, usos y puntos con nombre.
import type { Suelo } from '../art/d12';
import type { Pieza } from '../art/plaza';
import type { DirKey } from '../engine/input';

export interface ObjMapa {
  key: string;                 // clave de caché del dibujo
  pieza: () => Pieza;
  x: number; y: number;        // esquina superior izquierda de la huella (casillas)
  w: number; h: number;        // huella
  solido: boolean;
  /** Fila de profundidad (por defecto la última de la huella). 'suelo' = siempre debajo. */
  base?: number | 'suelo' | 'techo';
  dx?: number;                 // desplazamiento fino en píxeles
  /** Sin sombra proyectada (cosas planas o colgadas). */
  sinSombra?: boolean;
  humo?: [number, number];     // chimenea: punto de salida del humo (px relativos)
  /** Arte de lámina ya en lienzo (sustituye a `pieza`); oy = desplazamiento vertical en px. */
  lienzo?: () => { c: HTMLCanvasElement; oy: number } | null;
  /** Luces del arte (x, y, radio en px relativos a la imagen): farolas, ventanas, escaparates. */
  luces?: [number, number, number][];
}

export interface Destino { mapa: string; x: number; y: number; dir: DirKey; }
/** Salida andando por un borde del mapa (como las rutas de Pokémon): las casillas [desde, hasta] del borde
 *  llevan al mapa `mapa`, a la fila/columna `entrada`, desplazadas `desp` a lo largo del borde. */
export interface Borde { mapa: string; desde: number; hasta: number; desp: number; entrada: number; }

export interface MapaDef {
  id: string; nombre: string; w: number; h: number;
  exterior: boolean;
  suelo: Suelo[];
  solido: Uint8Array;
  objetos: ObjMapa[];
  puertas: Map<number, Destino>;
  bordes: Partial<Record<DirKey, Borde>>;
  usos: Map<number, string>;
  puntos: Record<string, [number, number, DirKey?]>;
  zonasZoom: { x: number; y: number; w: number; h: number; z: number }[];
  /** 0 = luz normal; 0..1 oscuridad ambiente (galería). */
  oscuro: number;
  /** Interior: dibujar fondo negro alrededor y pared arriba. */
  interior?: {
    /** Pared del 12 («madera», «piedra»…) o de otra lámina como «d11/adobe» (→ d11/in_pared_adobe). */
    pared: import('../art/interiores').Pared | `${string}/${string}`;
    ventanas?: number[];
    /** Arte del suelo de todo el interior y de sus ventanas (si no, el del 12). */
    suelo?: string; ventana?: string;
  };
  /** Mostradores: casillas a través de las que se habla con quien está detrás. */
  mostrador: Set<number>;
  /** Suelo pintado de una pieza (id de arte, a resolución de arte: se amplía al tamaño del mapa). */
  fondo?: string;
}

export class Constructor {
  d: MapaDef;
  constructor(id: string, nombre: string, w: number, h: number, exterior: boolean, sueloBase: Suelo) {
    this.d = {
      id, nombre, w, h, exterior, suelo: new Array(w * h).fill(sueloBase), solido: new Uint8Array(w * h), objetos: [],
      puertas: new Map(), bordes: {}, usos: new Map(), puntos: {}, zonasZoom: [], oscuro: 0, mostrador: new Set(),
    };
  }
  i(x: number, y: number) { return y * this.d.w + x; }
  suelo(x: number, y: number, w: number, h: number, s: Suelo) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.d.w && j < this.d.h) this.d.suelo[this.i(i, j)] = s;
    return this;
  }
  bloquear(x: number, y: number, w = 1, h = 1, v = 1) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.d.w && j < this.d.h) this.d.solido[this.i(i, j)] = v;
    return this;
  }
  obj(key: string, pieza: () => Pieza, x: number, y: number, w: number, h: number, solido = true, extra: Partial<ObjMapa> = {}) {
    this.d.objetos.push({ key, pieza, x, y, w, h, solido, ...extra });
    if (solido) this.bloquear(x, y, w, h);
    return this;
  }
  puerta(x: number, y: number, a: Destino) { this.d.puertas.set(this.i(x, y), a); this.bloquear(x, y, 1, 1, 0); return this; }
  borde(dir: DirKey, b: Borde) { this.d.bordes[dir] = b; return this; }
  uso(x: number, y: number, id: string) { this.d.usos.set(this.i(x, y), id); return this; }
  punto(nombre: string, x: number, y: number, dir?: DirKey) { this.d.puntos[nombre] = [x, y, dir]; return this; }
}

export const esSolido = (m: MapaDef, x: number, y: number) => x < 0 || y < 0 || x >= m.w || y >= m.h || !!m.solido[y * m.w + x];

/** Si andar desde (x, y) hacia `dir` sale del mapa por un borde con salida, a dónde lleva. */
export function salidaPorBorde(m: Pick<MapaDef, 'w' | 'h' | 'bordes'>, x: number, y: number, dir: DirKey): Destino | null {
  const b = m.bordes[dir]; if (!b) return null;
  const fuera = dir === 'up' ? y === 0 : dir === 'down' ? y === m.h - 1 : dir === 'left' ? x === 0 : x === m.w - 1;
  if (!fuera) return null;
  const a = dir === 'up' || dir === 'down' ? x : y;
  if (a < b.desde || a > b.hasta) return null;
  return dir === 'up' || dir === 'down' ? { mapa: b.mapa, x: a + b.desp, y: b.entrada, dir } : { mapa: b.mapa, x: b.entrada, y: a + b.desp, dir };
}
