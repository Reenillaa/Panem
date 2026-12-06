// Dibujo de un mapa: suelo pintado (en caché), pared de interiores, objetos y personajes
// ordenados por profundidad (fila de los pies), humo de chimeneas y oscuridad con luz.
import { TILE, paintGround } from '../art/d12';
import { pared } from '../art/interiores';
import { humo } from '../art/plaza';
import { rasterToCanvas } from '../engine/view';
import type { MapaDef, ObjMapa } from './mapa';

export interface Dibujable { baseY: number; draw(ctx: CanvasRenderingContext2D): void; }

const sueloCache = new Map<string, HTMLCanvasElement>();
const objCache = new Map<string, { c: HTMLCanvasElement; oy: number }>();
let humoFrames: HTMLCanvasElement[] | null = null;

function lienzoSuelo(m: MapaDef) {
  const key = `${m.id}:${m.w}x${m.h}:${m.suelo.length}:${m.interior?.pared ?? ''}`;
  let c = sueloCache.get(key);
  if (!c) {
    const r = paintGround(m.w, m.h, (x, y) => m.suelo[y * m.w + x]);
    if (m.interior) {
      const p = pared(m.w, m.interior.pared, m.id.length * 7);
      r.blit(p, 0, 0);
      // marco oscuro en los lados y abajo
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (x < 6 || x >= r.w - 6 || y >= r.h - 8) r.set(x, y, '#0d0b0c');
      for (let y = 2 * TILE; y < r.h - 8; y++) { r.set(6, y, '#00000066'); r.set(r.w - 7, y, '#00000066'); }
    }
    c = rasterToCanvas(r);
    sueloCache.set(key, c);
  }
  return c;
}

function lienzoObj(o: ObjMapa) {
  let v = objCache.get(o.key);
  if (!v) { const p = o.pieza(); v = { c: rasterToCanvas(p.r), oy: p.oy }; objCache.set(o.key, v); }
  return v;
}

export function olvidarCaches(prefijo?: string) {
  if (!prefijo) { objCache.clear(); return; }
  for (const k of [...objCache.keys()]) if (k.startsWith(prefijo)) objCache.delete(k);
}

/** Objetos del mapa como dibujables (para mezclarlos con los personajes). */
export function dibujablesMapa(m: MapaDef, t: number, vis: { x: number; y: number; w: number; h: number }): { suelo: Dibujable[]; mundo: Dibujable[]; techo: Dibujable[] } {
  const suelo: Dibujable[] = [], mundo: Dibujable[] = [], techo: Dibujable[] = [];
  if (!humoFrames) humoFrames = Array.from({ length: 24 }, (_, i) => rasterToCanvas(humo(i / 24 / 0.35, 1)));
  for (const o of m.objetos) {
    const { c, oy } = lienzoObj(o);
    const px = o.x * TILE + (o.dx ?? 0), py = o.y * TILE + oy;
    if (px > vis.x + vis.w || py > vis.y + vis.h || px + c.width < vis.x || py + c.height < vis.y) continue;
    const base = o.base === 'suelo' ? -1 : o.base === 'techo' ? 1e9 : ((typeof o.base === 'number' ? o.base : o.y + o.h - 1) + 1) * TILE - 1;
    const d: Dibujable = {
      baseY: base,
      draw: (ctx) => {
        ctx.drawImage(c, px, py);
        if (o.humo && m.exterior) { const f = humoFrames![Math.floor((t * 6 + o.x) % 24)]; ctx.drawImage(f, px + o.humo[0], py + o.humo[1] - 20); }
      },
    };
    (o.base === 'suelo' ? suelo : o.base === 'techo' ? techo : mundo).push(d);
  }
  return { suelo, mundo, techo };
}

export function dibujarSuelo(ctx: CanvasRenderingContext2D, m: MapaDef) {
  if (!m.exterior) { ctx.fillStyle = '#0d0b0c'; ctx.fillRect(-2000, -2000, m.w * TILE + 4000, m.h * TILE + 4000); }
  ctx.drawImage(lienzoSuelo(m), 0, 0);
}

/** Tinte de hora del día y oscuridad con un círculo de luz alrededor del jugador. */
export function dibujarLuz(ctx: CanvasRenderingContext2D, m: MapaDef, cam: { x: number; y: number; w: number; h: number }, noche: number, luz?: { x: number; y: number; r: number }) {
  const oscuro = Math.max(m.oscuro, m.exterior ? noche : 0);
  if (oscuro <= 0.01) return;
  ctx.save();
  if (luz) {
    const g = ctx.createRadialGradient(luz.x, luz.y, luz.r * 0.25, luz.x, luz.y, luz.r);
    g.addColorStop(0, 'rgba(10,8,20,0)');
    g.addColorStop(1, `rgba(10,8,20,${oscuro})`);
    ctx.fillStyle = g;
  } else ctx.fillStyle = `rgba(14,12,32,${oscuro})`;
  ctx.fillRect(cam.x - 4, cam.y - 4, cam.w + 8, cam.h + 8);
  ctx.restore();
}
