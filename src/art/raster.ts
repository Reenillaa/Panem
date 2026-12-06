// Lienzo RGBA independiente del navegador: el mismo código pinta en el juego
// y en el exportador de PNG (scripts/export-art.ts).

export type RGBA = [number, number, number, number];

const cache = new Map<string, RGBA>();
export function hex(c: string): RGBA {
  let v = cache.get(c);
  if (v) return v;
  const s = c.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((x) => x + x).join('') : s.slice(0, 6), 16);
  const a = s.length === 8 ? parseInt(s.slice(6, 8), 16) : 255;
  v = [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
  cache.set(c, v);
  return v;
}

export class Raster {
  readonly data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  set(x: number, y: number, c: string | RGBA | null) {
    if (c === null) return;
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = typeof c === 'string' ? hex(c) : c;
    const i = (y * this.w + x) * 4;
    if (a >= 255) {
      this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b; this.data[i + 3] = 255;
    } else if (a > 0) {
      const sa = a / 255, da = this.data[i + 3] / 255;
      const oa = sa + da * (1 - sa);
      this.data[i] = (r * sa + this.data[i] * da * (1 - sa)) / oa;
      this.data[i + 1] = (g * sa + this.data[i + 1] * da * (1 - sa)) / oa;
      this.data[i + 2] = (b * sa + this.data[i + 2] * da * (1 - sa)) / oa;
      this.data[i + 3] = oa * 255;
    }
  }
  get(x: number, y: number): RGBA {
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }
  alpha(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[(y * this.w + x) * 4 + 3];
  }
  clear(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[(y * this.w + x) * 4 + 3] = 0;
  }
  rect(x: number, y: number, w: number, h: number, c: string | RGBA) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  hline(x: number, y: number, w: number, c: string) { for (let i = 0; i < w; i++) this.set(x + i, y, c); }
  vline(x: number, y: number, h: number, c: string) { for (let j = 0; j < h; j++) this.set(x, y + j, c); }
  frame(x: number, y: number, w: number, h: number, c: string) {
    this.hline(x, y, w, c); this.hline(x, y + h - 1, w, c); this.vline(x, y, h, c); this.vline(x + w - 1, y, h, c);
  }
  /** Copia otro raster (respeta alfa). flip=true lo refleja en horizontal. */
  blit(src: Raster, dx: number, dy: number, flip = false, sx = 0, sy = 0, sw = src.w, sh = src.h) {
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
      const xx = flip ? sx + sw - 1 - i : sx + i;
      const p = src.get(xx, sy + j);
      if (p[3]) this.set(dx + i, dy + j, p);
    }
  }
  /** Dibuja una plantilla de texto: cada carácter se traduce con la paleta. */
  stamp(rows: string[], dx: number, dy: number, pal: Record<string, string | null | undefined>, flip = false) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (c === undefined || c === null) continue;
        this.set(flip ? dx + row.length - 1 - i : dx + i, dy + j, c);
      }
    }
  }
  /** Contorno exterior de 1 px alrededor de los píxeles opacos. */
  outline(c: string, diag = false) {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.alpha(x, y)) continue;
      const n = this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1) ||
        (diag && (this.alpha(x - 1, y - 1) || this.alpha(x + 1, y + 1) || this.alpha(x + 1, y - 1) || this.alpha(x - 1, y + 1)));
      if (n) add.push(x, y);
    }
    for (let k = 0; k < add.length; k += 2) this.set(add[k], add[k + 1], c);
  }
  /** Multiplica el color (sombra/tinte) en una región. */
  tint(x: number, y: number, w: number, h: number, c: string, amount: number) {
    const [tr, tg, tb] = hex(c);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const xx = x + i, yy = y + j;
      if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) continue;
      const k = (yy * this.w + xx) * 4;
      if (!this.data[k + 3]) continue;
      this.data[k] += (tr - this.data[k]) * amount;
      this.data[k + 1] += (tg - this.data[k + 1]) * amount;
      this.data[k + 2] += (tb - this.data[k + 2]) * amount;
    }
  }
  clone(): Raster { const r = new Raster(this.w, this.h); r.data.set(this.data); return r; }
}

/** Ruido determinista por coordenada (para texturas sin repetición visible). */
export function noise2(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function shade(c: string, f: number): string {
  const [r, g, b] = hex(c);
  const k = (v: number) => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  return '#' + [k(r), k(g), k(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function mix(a: string, b: string, t: number): string {
  const A = hex(a), B = hex(b);
  return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
}
