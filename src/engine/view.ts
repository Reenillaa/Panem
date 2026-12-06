// Vista: 960x540 unidades internas (24 x 13,5 casillas de 40 px), escaladas con píxel nítido.
// El lienzo trabaja a resolución física: escala entera (x2 en 1920, x3 en Retina de 1440)
// y, con zoom (plaza a 0,8), cada píxel del mundo ocupa 1 o 2 píxeles físicos sin difuminar.
import { Raster } from '../art/raster';

export const VIEW_W = 960, VIEW_H = 540;

export function rasterToCanvas(r: Raster): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = r.w; c.height = r.h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(r.w, r.h);
  img.data.set(r.data);
  ctx.putImageData(img, 0, 0);
  return c;
}

export class View {
  readonly canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** píxeles CSS por unidad interna */
  cssScale = 1;
  /** píxeles físicos por unidad interna (entero si cabe) */
  k = 1;
  zoom = 1;
  constructor(host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.imageRendering = 'pixelated';
    host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    addEventListener('resize', () => this.fit());
    this.fit();
  }
  fit() {
    const dpr = devicePixelRatio || 1;
    const fit = Math.min((innerWidth * dpr) / VIEW_W, (innerHeight * dpr) / VIEW_H);
    this.k = fit >= 1 ? Math.floor(fit) : 1;
    const phys = fit >= 1 ? this.k : fit;
    this.canvas.width = Math.round(VIEW_W * Math.max(1, this.k));
    this.canvas.height = Math.round(VIEW_H * Math.max(1, this.k));
    this.cssScale = phys / dpr;
    this.canvas.style.width = `${VIEW_W * this.cssScale}px`;
    this.canvas.style.height = `${VIEW_H * this.cssScale}px`;
    this.ctx.imageSmoothingEnabled = false;
  }
  /** Ancho y alto visibles del mundo con el zoom actual. */
  get worldW() { return VIEW_W / this.zoom; }
  get worldH() { return VIEW_H / this.zoom; }
  /** Prepara el dibujo del mundo con la cámara en (camX, camY) píxeles del mundo. */
  begin(camX: number, camY: number) {
    const s = this.k * this.zoom;
    this.ctx.setTransform(s, 0, 0, s, -Math.round(camX * s), -Math.round(camY * s));
    this.ctx.imageSmoothingEnabled = false;
  }
  /** Dibujo en unidades internas de pantalla (sin cámara). */
  screen() { this.ctx.setTransform(this.k, 0, 0, this.k, 0, 0); }
  /** Mundo -> píxeles CSS relativos a la esquina del lienzo. */
  toCss(wx: number, wy: number, camX: number, camY: number) {
    return { x: (wx - camX) * this.zoom * this.cssScale, y: (wy - camY) * this.zoom * this.cssScale };
  }
}
