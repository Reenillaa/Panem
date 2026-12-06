// Generador pseudoaleatorio determinista con semillas derivadas.
// La misma semilla + la misma CONTENT_VERSION reproducen el punto de partida.

export const CONTENT_VERSION = 'c1.0';

export function hashString(s: string): number {
  // FNV-1a 32 bits + mezcla final
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

export class Rng {
  private s: number;
  constructor(seed: number | string) {
    this.s = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
    if (this.s === 0) this.s = 0x9e3779b9;
  }
  /** Estado interno, para guardar simulaciones y reanudarlas. */
  get state() { return this.s; }
  set state(v: number) { this.s = v >>> 0; }
  next(): number {
    // mulberry32
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  chance(p: number): boolean { return this.next() < p; }
  pick<T>(arr: readonly T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  weighted<T>(items: readonly { w: number; v: T }[]): T {
    const total = items.reduce((a, b) => a + b.w, 0);
    let r = this.next() * total;
    for (const it of items) { if ((r -= it.w) <= 0) return it.v; }
    return items[items.length - 1].v;
  }
  shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  sample<T>(arr: readonly T[], n: number): T[] { return this.shuffle(arr.slice()).slice(0, n); }
}

/** Semillas derivadas separadas: historia, candidatos, obstáculos, eventos, arte... */
export function derive(seed: string, stream: string): Rng {
  return new Rng(hashString(`${CONTENT_VERSION}|${seed}|${stream}`));
}

const SEED_WORDS = [
  'CARBON', 'VETA', 'PRADERA', 'LINTERNA', 'HOLLIN', 'PAN', 'VALLA', 'BRASA', 'GALERIA', 'SILBO',
  'CENIZA', 'NOGAL', 'TIZON', 'GRISU', 'ANDEN', 'ZORZAL', 'ROBLE', 'CANDIL', 'MECHA', 'ESCARCHA',
];

export function randomSeed(): string {
  const r = new Rng((Math.random() * 2 ** 32) >>> 0);
  return `${r.pick(SEED_WORDS)}-${r.int(100, 999)}-${r.pick(SEED_WORDS)}`;
}

export function normalizeSeed(s: string): string {
  return s.trim().toUpperCase().replace(/\s+/g, '-').replace(/[^A-Z0-9Ñ-]/g, '').slice(0, 32) || randomSeed();
}
