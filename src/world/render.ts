// Dibujo de un mapa: suelo pintado (en caché), pared de interiores, objetos y personajes
// ordenados por profundidad (fila de los pies), humo de chimeneas y oscuridad con luz.
import { TILE, paintGround } from '../art/d12';
import { pared } from '../art/interiores';
import { humo } from '../art/plaza';
import { rasterToCanvas } from '../engine/view';
import type { MapaDef, ObjMapa } from './mapa';
import { arte } from '../engine/arte';

// Texturas de la lámina D12-collage por tipo de suelo (exteriores).
const TEXTURAS: Partial<Record<string, { id: string; tinte?: string }>> = {
  adoquin: { id: 'd12c/suelo_adoquin' }, grava: { id: 'd12c/suelo_grava' }, losa: { id: 'd12c/suelo_losa' },
  carbon: { id: 'd12c/suelo_carbon' }, tierra: { id: 'd12c/suelo_tierra' },
  hierba: { id: 'd12c/suelo_hierba' }, pradera: { id: 'd12c/suelo_pradera' }, bosque: { id: 'd12c/suelo_bosque' },
};

/** Pinta las texturas encima del suelo procedural, con borde irregular (escalonado) entre tipos. */
function texturizar(c: HTMLCanvasElement, m: MapaDef) {
  if (!m.exterior) return;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const pats = new Map<string, CanvasPattern>();
  for (const [k, t] of Object.entries(TEXTURAS)) { const img = t && arte(t.id); if (img) pats.set(k, ctx.createPattern(img, 'repeat')!); }
  if (!pats.size) return;
  const T = TILE, s = (x: number, y: number) => m.suelo[y * m.w + x];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const k = s(x, y), p = pats.get(k); if (!p) continue;
    ctx.fillStyle = p; ctx.fillRect(x * T, y * T, T, T);
    const tinte = TEXTURAS[k]?.tinte; if (tinte) { ctx.fillStyle = tinte; ctx.fillRect(x * T, y * T, T, T); }
    // borde dentado hacia el vecino de otro tipo (pixel de arte = 2 px)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || s(nx, ny) === k || !pats.has(s(nx, ny))) continue;
      ctx.fillStyle = p;
      for (let i = 0; i < T; i += 4) {
        const prof = 2 + (((x * 31 + y * 17 + i * 7) % 5) * 2);
        if (dx === 1) ctx.fillRect(x * T + T, y * T + i, prof, 4); else if (dx === -1) ctx.fillRect(x * T - prof, y * T + i, prof, 4);
        else if (dy === 1) ctx.fillRect(x * T + i, y * T + T, 4, prof); else ctx.fillRect(x * T + i, y * T - prof, 4, prof);
      }
    }
  }
}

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
    texturizar(c, m);
    sueloCache.set(key, c);
  }
  return c;
}

function lienzoObj(o: ObjMapa) {
  let v = objCache.get(o.key);
  if (!v) { const l = o.lienzo?.(); if (l) v = l; else { const p = o.pieza(); v = { c: rasterToCanvas(p.r), oy: p.oy }; } objCache.set(o.key, v); }
  return v;
}

export function olvidarCaches(prefijo?: string) {
  if (!prefijo) { objCache.clear(); return; }
  for (const k of [...objCache.keys()]) if (k.startsWith(prefijo)) objCache.delete(k);
}

/** Objetos del mapa como dibujables (para mezclarlos con los personajes). */
export interface Luz { x: number; y: number; r: number; }

export function dibujablesMapa(m: MapaDef, t: number, vis: { x: number; y: number; w: number; h: number }): { suelo: Dibujable[]; mundo: Dibujable[]; techo: Dibujable[]; luces: Luz[] } {
  const suelo: Dibujable[] = [], mundo: Dibujable[] = [], techo: Dibujable[] = [], luces: Luz[] = [];
  if (!humoFrames) humoFrames = Array.from({ length: 24 }, (_, i) => rasterToCanvas(humo(i / 24 / 0.35, 1)));
  for (const o of m.objetos) {
    const { c, oy } = lienzoObj(o);
    const px = o.x * TILE + (o.dx ?? 0), py = o.y * TILE + oy;
    if (px > vis.x + vis.w || py > vis.y + vis.h || px + c.width < vis.x || py + c.height < vis.y) continue;
    if (o.luces) for (const [lx, ly, r] of o.luces) luces.push({ x: px + lx, y: py + ly, r });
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
  return { suelo, mundo, techo, luces };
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

/** Halos cálidos de farolas, ventanas y escaparates (suma de luz) cuando atardece u oscurece. */
export function dibujarHalos(ctx: CanvasRenderingContext2D, luces: Luz[], fuerza: number, t: number) {
  if (fuerza <= 0.02 || !luces.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of luces) {
    const parpadeo = 1 + Math.sin(t * 7 + l.x * 0.13) * 0.04;
    const r = l.r * parpadeo;
    const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
    g.addColorStop(0, `rgba(255,190,90,${0.55 * fuerza})`);
    g.addColorStop(0.35, `rgba(240,140,50,${0.22 * fuerza})`);
    g.addColorStop(1, 'rgba(200,90,30,0)');
    ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
  }
  ctx.restore();
}
