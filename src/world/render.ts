// Dibujo de un mapa: suelo pintado (en caché), pared de interiores, objetos y personajes
// ordenados por profundidad (fila de los pies), humo de chimeneas y oscuridad con luz.
import { TILE, paintGround } from '../art/d12';
import { pared, type Pared } from '../art/interiores';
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
  const fondo = m.fondo ? arte(m.fondo) : null;
  if (!c && fondo) {
    const [cv, cx] = lienzo(m.w * TILE, m.h * TILE);
    cx.drawImage(fondo, 0, 0, m.w * TILE, m.h * TILE);
    sueloCache.set(key, cv);
    return cv;
  }
  if (!c) {
    const r = paintGround(m.w, m.h, (x, y) => m.suelo[y * m.w + x]);
    if (m.interior) {
      const p = pared(m.w, m.interior.pared.includes('/') ? 'revoque' : m.interior.pared as Pared, m.id.length * 7);
      r.blit(p, 0, 0);
      // marco oscuro en los lados y abajo
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (x < 6 || x >= r.w - 6 || y >= r.h - 8) r.set(x, y, '#0d0b0c');
      for (let y = 2 * TILE; y < r.h - 8; y++) { r.set(6, y, '#00000066'); r.set(r.w - 7, y, '#00000066'); }
    }
    c = rasterToCanvas(r);
    texturizar(c, m);
    interiorDeLamina(c, m);
    sueloCache.set(key, c);
  }
  return c;
}

const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; return [c, x] as const; };
const SUELO_INT: Partial<Record<string, string>> = { madera: 'd12c/in_suelo_madera', losa: 'd12c/in_suelo_losa', roca: 'd12c/in_suelo_roca' };
/** Arte de pared de un interior: «madera» → d12c/in_pared_madera; «d11/adobe» → d11/in_pared_adobe. */
const idPared = (p: string, k: 'pared' | 'lado') => (p.includes('/') ? p.replace('/', `/in_${k}_`) : `d12c/in_${k}_${p}`);

/** Interiores con el arte de las filas 2-3 de la lámina: suelo de tablas o losas, muros laterales y
 *  muro delantero cortado (con hueco en la puerta). La pared del fondo va aparte (más alta que el mapa). */
function interiorDeLamina(c: HTMLCanvasElement, m: MapaDef) {
  if (!m.interior) return;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  const T = TILE;
  for (let y = 2; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const id = m.interior.suelo ?? SUELO_INT[m.suelo[y * m.w + x]], img = id && arte(id); if (!img) continue;
    ctx.fillStyle = ctx.createPattern(img, 'repeat')!; ctx.fillRect(x * T, y * T, T, T);
  }
  const lado = arte(idPared(m.interior.pared, 'lado')); if (!lado) return;
  // sombra de la pared sobre el suelo
  const g = ctx.createLinearGradient(0, 2 * T, 0, 2 * T + 18); g.addColorStop(0, 'rgba(10,6,6,0.55)'); g.addColorStop(1, 'rgba(10,6,6,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 2 * T, m.w * T, 18);
  ctx.fillStyle = ctx.createPattern(lado, 'repeat')!;
  ctx.fillRect(0, 0, 16, m.h * T); ctx.fillRect(m.w * T - 16, 0, 16, m.h * T);
  // muro delantero (de canto) con hueco y felpudo en la salida
  const salidas = [...m.puertas.keys()].map((k) => [k % m.w, Math.floor(k / m.w)]).filter(([, y]) => y === m.h - 1).map(([x]) => x);
  for (let x = 0; x < m.w; x++) {
    if (salidas.includes(x)) { ctx.fillStyle = '#6e3a2c'; ctx.fillRect(x * T + 4, m.h * T - 22, T - 8, 14); ctx.fillStyle = '#8e5238'; ctx.fillRect(x * T + 6, m.h * T - 20, T - 12, 2); continue; }
    ctx.save(); ctx.translate(x * T, m.h * T - 16); ctx.rotate(0); ctx.fillStyle = ctx.createPattern(lado, 'repeat')!; ctx.fillRect(0, 0, T, 16); ctx.restore();
    ctx.fillStyle = '#1e181a'; ctx.fillRect(x * T, m.h * T - 17, T, 2);
  }
  const s2 = ctx.createLinearGradient(16, 0, 30, 0); s2.addColorStop(0, 'rgba(10,6,6,0.45)'); s2.addColorStop(1, 'rgba(10,6,6,0)');
  ctx.fillStyle = s2; ctx.fillRect(16, 2 * T, 14, (m.h - 2) * T);
  const s3 = ctx.createLinearGradient(m.w * T - 16, 0, m.w * T - 30, 0); s3.addColorStop(0, 'rgba(10,6,6,0.45)'); s3.addColorStop(1, 'rgba(10,6,6,0)');
  ctx.fillStyle = s3; ctx.fillRect(m.w * T - 30, 2 * T, 14, (m.h - 2) * T);
}

const paredCache = new Map<string, HTMLCanvasElement>();
/** Pared del fondo de 3 casillas de alto (1 por encima del mapa) con ventanas de la lámina. */
function lienzoPared(m: MapaDef): HTMLCanvasElement | null {
  if (!m.interior) return null;
  const key = `${m.id}:${m.w}:${m.interior.pared}:${(m.interior.ventanas ?? []).join(',')}`;
  let c = paredCache.get(key);
  if (c) return c;
  const img = arte(idPared(m.interior.pared, 'pared')), lado = arte(idPared(m.interior.pared, 'lado'));
  if (!img || !lado) return null;
  const T = TILE, W = m.w * T, H = 3 * T;
  const [cc, ctx] = lienzo(W, H);
  ctx.fillStyle = ctx.createPattern(img, 'repeat')!; ctx.fillRect(0, 0, W, H);
  const v = arte(m.interior.ventana ?? 'd12c/in_ventana');
  if (v) for (const x of m.interior.ventanas ?? []) ctx.drawImage(v, x * T + (T - v.width) / 2, T + 6);
  ctx.fillStyle = ctx.createPattern(lado, 'repeat')!; ctx.fillRect(0, 0, 16, H); ctx.fillRect(W - 16, 0, 16, H);
  const g = ctx.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, 'rgba(8,6,8,0.7)'); g.addColorStop(1, 'rgba(8,6,8,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 30);
  ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, 2);
  paredCache.set(key, cc);
  return cc;
}

/** Dibujo de un objeto, en caché por mapa y clave (la misma clave puede ser otro mueble en otra sala). */
function lienzoObj(o: ObjMapa, mapa: string) {
  const k = `${mapa}/${o.key}`;
  let v = objCache.get(k);
  if (!v) { const l = o.lienzo?.(); if (l) v = l; else { const p = o.pieza(); v = { c: rasterToCanvas(p.r), oy: p.oy }; } objCache.set(k, v); }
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
    const { c, oy } = lienzoObj(o, m.id);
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
  const p = lienzoPared(m); if (p) ctx.drawImage(p, 0, -TILE);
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
