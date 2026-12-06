// Recoloreado por piezas de una hoja de personaje (pelo, piel, chaqueta, bufanda, camisa, pantalón, botas).
// Cada hoja base trae <nombre>_capas.png: canal R = pieza de cada píxel (0 = fija: contorno, ojos, costuras).
// Se conserva el sombreado del dibujo: luminancia destino = media de la rampa * (luminancia origen / media origen),
// y se toma el color de la rampa más cercano, de modo que el resultado sigue usando una paleta corta.
import type { Sheet } from './sprites';

export const PIEZAS = ['fija', 'pelo', 'piel', 'chaqueta', 'bufanda', 'camisa', 'pantalon', 'botas'] as const;
export type Pieza = Exclude<(typeof PIEZAS)[number], 'fija'>;
/** Rampas por pieza, de oscuro a claro, en hex. Las piezas ausentes conservan el color original. */
export type Aspecto = Partial<Record<Pieza, string[]>>;

const lum = (r: number, g: number, b: number) => 0.3 * r + 0.59 * g + 0.11 * b;
const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function pixels(src: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; x.drawImage(src, 0, 0);
  return x.getImageData(0, 0, w, h);
}

const capasCache = new Map<string, Promise<ImageData>>();
export function cargarCapas(nombre: string, w: number, h: number) {
  if (!capasCache.has(nombre)) capasCache.set(nombre, (async () => {
    const img = new Image(); img.src = `${import.meta.env.BASE_URL}sprites/${nombre}_capas.png`; await img.decode();
    return pixels(img, w, h);
  })());
  return capasCache.get(nombre)!;
}

/** Devuelve una hoja nueva (lienzo) con las piezas cambiadas a las rampas del aspecto. */
export function recolorear(base: Sheet, capas: ImageData, aspecto: Aspecto): Sheet {
  const w = base.img.width, h = base.img.height;
  const src = pixels(base.img, w, h);
  const out = new ImageData(new Uint8ClampedArray(src.data), w, h);
  PIEZAS.forEach((nombre, k) => {
    if (k === 0) return;
    const ramp = aspecto[nombre as Pieza];
    if (!ramp?.length) return;
    const rc = ramp.map(hexRGB), rl = rc.map(([r, g, b]) => lum(r, g, b));
    const tmid = [...rl].sort((a, b) => a - b)[rl.length >> 1];
    const idx: number[] = [], ls: number[] = [];
    for (let i = 0; i < w * h; i++) {
      const d = src.data, j = i * 4;
      if (capas.data[j] !== k || d[j + 3] === 0 || d[j] + d[j + 1] + d[j + 2] < 80) continue;
      idx.push(j); ls.push(lum(d[j], d[j + 1], d[j + 2]));
    }
    if (!idx.length) return;
    const smid = [...ls].sort((a, b) => a - b)[ls.length >> 1] || 1;
    idx.forEach((j, n) => {
      const want = tmid * ls[n] / smid;
      let best = 0;
      for (let q = 1; q < rl.length; q++) if (Math.abs(rl[q] - want) < Math.abs(rl[best] - want)) best = q;
      out.data[j] = rc[best][0]; out.data[j + 1] = rc[best][1]; out.data[j + 2] = rc[best][2];
    });
  });
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.putImageData(out, 0, 0);
  return { img: c, meta: base.meta };
}
