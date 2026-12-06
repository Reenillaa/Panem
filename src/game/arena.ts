// Arena pequeña del capítulo 1: bosque generado con semilla, cuadrícula en tiempo real.
// Los tributos de la IA se simulan también fuera de cámara (se mueven, buscan agua y comida,
// pelean entre sí). Necesidades, día y noche, cañonazos y retratos en el cielo.
// Sin DOM: la escena del juego lo dibuja y la simulación de pruebas lo ejecuta sin pantalla.
import { derive, Rng } from '../core/rng';
import type { Estado, Tributo } from './estado';
import type { ObjetoId } from './datos';
import { PATROCINADORES } from './datos';

export const AW = 46, AH = 34;
export type Celda = 'hierba' | 'arbol' | 'agua' | 'roca' | 'arbusto' | 'bayas' | 'arcon' | 'tierra';

export interface Agente {
  id: string; x: number; y: number; vivo: boolean;
  salud: number; hambre: number; sed: number; energia: number;
  arma: number; objetivo?: [number, number]; espera: number;
  huyeHasta: number; cazandoA?: string;
}

export interface Arena {
  semilla: string;
  t: number;                    // segundos de arena
  dia: number;                  // día de arena (1..)
  noche: boolean;
  mapa: Celda[];
  suministros: { x: number; y: number; o: ObjetoId }[];
  agentes: Agente[];            // índice 0: el jugador
  muertosHoy: string[];
  canones: { t: number; id: string }[];
  registro: string[];
  regalos: number;              // regalos de patrocinadores recibidos
  terminado?: 'victoria' | 'derrota';
}

const DIA_S = 150, NOCHE_S = 70;
export const idx = (x: number, y: number) => y * AW + x;
export const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < AW && y < AH;
export const pisable = (c: Celda) => c !== 'arbol' && c !== 'agua' && c !== 'roca' && c !== 'arcon';

function smooth(r: number[], x: number, y: number, s: number) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy;
  const g = (i: number, j: number) => r[((j & 15) * 16 + (i & 15))];
  const a = g(gx, gy), b = g(gx + 1, gy), c = g(gx, gy + 1), d2 = g(gx + 1, gy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d2) * fx * fy;
}

export function generarMapa(semilla: string): { mapa: Celda[]; suministros: Arena['suministros'] } {
  const r = derive(semilla, 'arena:mapa');
  const ruido = Array.from({ length: 256 }, () => r.next());
  const ruido2 = Array.from({ length: 256 }, () => r.next());
  const mapa: Celda[] = new Array(AW * AH).fill('hierba');
  const cx = AW >> 1, cy = AH >> 1;
  // lago en un cuadrante y arroyo que lo cruza
  const lx = r.pick([8, AW - 9]), ly = r.pick([7, AH - 8]);
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const n = smooth(ruido, x, y, 5), m = smooth(ruido2, x, y, 3);
    const dc = Math.hypot(x - cx, y - cy);
    let c: Celda = 'hierba';
    if (dc > 4.5) {
      if (n > 0.58) c = 'arbol'; else if (n > 0.5 && m > 0.5) c = 'arbusto'; else if (m > 0.86) c = 'roca'; else if (m < 0.08) c = 'bayas';
    } else if (dc < 2.2) c = 'tierra';
    if (Math.hypot((x - lx) / 1.4, y - ly) < 3.6 + (m - 0.5) * 1.4) c = 'agua';
    if (x === 0 || y === 0 || x === AW - 1 || y === AH - 1) c = 'arbol';
    mapa[idx(x, y)] = c;
  }
  // arroyo serpenteante de oeste a este
  let sy = r.int(5, AH - 6);
  for (let x = 1; x < AW - 1; x++) {
    sy += r.int(-1, 1); sy = Math.max(3, Math.min(AH - 4, sy));
    if (Math.abs(x - cx) < 6 && Math.abs(sy - cy) < 5) continue;
    mapa[idx(x, sy)] = 'agua';
    if (x % 9 === 4) mapa[idx(x, sy)] = 'tierra'; // vados
  }
  mapa[idx(cx, cy)] = 'arcon'; mapa[idx(cx - 1, cy)] = 'arcon';
  // suministros alrededor del arcón
  const objs: ObjetoId[] = ['cuchillo', 'pan', 'agua', 'venda', 'cuerda', 'galleta', 'honda', 'unguento', 'pan', 'agua'];
  const suministros = objs.map((o, i) => {
    const a = (i / objs.length) * Math.PI * 2;
    return { x: Math.round(cx + Math.cos(a) * 3), y: Math.round(cy + Math.sin(a) * 2.5), o };
  }).filter((s) => pisable(mapa[idx(s.x, s.y)]));
  return { mapa, suministros };
}

export function crearArena(e: Estado): Arena {
  const ed = e.edicion!;
  const semilla = `${e.semilla}:arena:${ed.intentos}`;
  const { mapa, suministros } = generarMapa(semilla);
  const cx = AW >> 1, cy = AH >> 1;
  const todos = ['jugador', ...ed.rivales.map((t) => t.id)];
  const agentes: Agente[] = todos.map((id, i) => {
    const a = (i / todos.length) * Math.PI * 2 + Math.PI / 2;
    let x = Math.round(cx + Math.cos(a) * 6), y = Math.round(cy + Math.sin(a) * 5);
    while (!pisable(mapa[idx(x, y)])) { mapa[idx(x, y)] = 'tierra'; }
    const t = ed.rivales.find((r) => r.id === id);
    return { id, x, y, vivo: true, salud: 100, hambre: 90, sed: 90, energia: 100, arma: id === 'jugador' ? 0 : (t && t.stats.fuerza > 12 ? 2 : 0), espera: 0, huyeHasta: 0 };
  });
  return { semilla, t: 0, dia: 1, noche: false, mapa, suministros, agentes, muertosHoy: [], canones: [], registro: [], regalos: 0 };
}

export const jugadorA = (a: Arena) => a.agentes[0];
export const agente = (a: Arena, id: string) => a.agentes.find((g) => g.id === id)!;
export const vivos = (a: Arena) => a.agentes.filter((g) => g.vivo);

/** Paso hacia un objetivo evitando obstáculos (búsqueda en anchura corta). */
export function paso(a: Arena, g: Agente, tx: number, ty: number, ocupado: (x: number, y: number) => boolean): [number, number] | null {
  if (g.x === tx && g.y === ty) return null;
  const W = 18, seen = new Map<number, number>(), q: [number, number][] = [[g.x, g.y]];
  seen.set(idx(g.x, g.y), -1);
  let found = -1;
  while (q.length && seen.size < W * W) {
    const [x, y] = q.shift()!;
    if (x === tx && y === ty) { found = idx(x, y); break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = idx(nx, ny);
      if (!dentro(nx, ny) || seen.has(k)) continue;
      const objetivo = nx === tx && ny === ty;
      if (!objetivo && (!pisable(a.mapa[k]) || ocupado(nx, ny))) continue;
      if (objetivo && !pisable(a.mapa[k])) { seen.set(k, idx(x, y)); found = k; q.length = 0; break; }
      seen.set(k, idx(x, y)); q.push([nx, ny]);
    }
  }
  if (found < 0) {
    // sin camino: acercarse en línea recta
    const dx = Math.sign(tx - g.x), dy = Math.sign(ty - g.y);
    for (const [sx, sy] of [[dx, 0], [0, dy]]) { const nx = g.x + sx, ny = g.y + sy; if ((sx || sy) && dentro(nx, ny) && pisable(a.mapa[idx(nx, ny)]) && !ocupado(nx, ny)) return [nx, ny]; }
    return null;
  }
  let k = found, prev = seen.get(k)!;
  while (prev !== idx(g.x, g.y) && prev >= 0) { k = prev; prev = seen.get(k)!; }
  const nx = k % AW, ny = Math.floor(k / AW);
  if (!pisable(a.mapa[k]) || ocupado(nx, ny)) return null;
  return [nx, ny];
}

function cercano(a: Arena, g: Agente, tipo: Celda, radio = 30): [number, number] | null {
  let best: [number, number] | null = null, bd = 1e9;
  for (let y = Math.max(0, g.y - radio); y < Math.min(AH, g.y + radio); y++) for (let x = Math.max(0, g.x - radio); x < Math.min(AW, g.x + radio); x++) {
    if (a.mapa[idx(x, y)] !== tipo) continue;
    const dd = Math.abs(x - g.x) + Math.abs(y - g.y);
    if (dd < bd) { bd = dd; best = [x, y]; }
  }
  return best;
}

export interface EventoArena { tipo: 'canon' | 'encuentro' | 'regalo' | 'noche' | 'dia' | 'victoria' | 'retiro_aliado'; id?: string; texto: string; objeto?: ObjetoId; }

/**
 * Avanza la arena dt segundos. La IA decide cada 0,35 s (≈ un paso por casilla).
 * El jugador se mueve fuera (escena) o lo mueve `politica` en la simulación sin pantalla.
 */
export function tick(a: Arena, e: Estado, dt: number, r: Rng): EventoArena[] {
  const ev: EventoArena[] = [];
  if (a.terminado) return ev;
  const ed = e.edicion!;
  a.t += dt;
  const ciclo = DIA_S + NOCHE_S, enCiclo = a.t % ciclo, nocheAhora = enCiclo >= DIA_S;
  if (nocheAhora && !a.noche) { a.noche = true; ev.push({ tipo: 'noche', texto: a.muertosHoy.length ? `Cae la noche. En el cielo: ${a.muertosHoy.map((id) => nombre(e, id)).join(', ')}.` : 'Cae la noche. Hoy el cielo no muestra a nadie.' }); }
  if (!nocheAhora && a.noche) { a.noche = false; a.dia++; a.muertosHoy = []; ev.push({ tipo: 'dia', texto: `Amanece el día ${a.dia} en la arena.` }); }

  // necesidades del jugador
  const j = jugadorA(a);
  const n = e.necesidades;
  n.hambre = Math.max(0, n.hambre - dt * 0.18);
  n.sed = Math.max(0, n.sed - dt * 0.26);
  n.energia = Math.max(0, n.energia - dt * (a.noche ? 0.2 : 0.1));
  if (n.sed <= 0 || n.hambre <= 0) n.salud = Math.max(0, n.salud - dt * 0.6);
  else if (n.sed > 45 && n.hambre > 45) n.salud = Math.min(100, n.salud + dt * (n.energia > 30 ? 0.35 : 0.15));
  j.salud = n.salud;
  if (n.salud <= 0 && j.vivo) { j.vivo = false; a.terminado = 'derrota'; a.registro.push(`${e.jugador.nombre} cae (${n.sed <= 0 ? 'sed' : n.hambre <= 0 ? 'hambre' : 'heridas'})`); ev.push({ tipo: 'canon', id: 'jugador', texto: 'Suena un cañonazo. Es por ti.' }); return ev; }

  // regalos de patrocinadores cuando algo aprieta
  if (ed.patrocinadores.length && a.regalos < ed.patrocinadores.length * 2 && (n.salud < 45 || n.sed < 25 || n.hambre < 25) && r.chance(dt * 0.05)) {
    const p = PATROCINADORES.find((x) => x.id === ed.patrocinadores[a.regalos % ed.patrocinadores.length])!;
    const o = n.salud < 45 ? p.regalo.find((x) => ['venda', 'unguento', 'botiquin'].includes(x)) ?? p.regalo[0] : n.sed < 25 ? p.regalo.find((x) => ['agua', 'cantimplora'].includes(x)) ?? p.regalo[0] : p.regalo.find((x) => ['pan_nuez', 'pan'].includes(x)) ?? p.regalo[0];
    a.regalos++;
    ev.push({ tipo: 'regalo', objeto: o, texto: `Un paracaídas plateado: regalo de ${p.nombre}.` });
  }

  // IA
  const ocupado = (x: number, y: number, yo?: Agente) => a.agentes.some((g) => g !== yo && g.vivo && g.x === x && g.y === y);
  for (const g of a.agentes) {
    if (!g.vivo || g.id === 'jugador') continue;
    const t = ed.rivales.find((x) => x.id === g.id)!;
    g.hambre = Math.max(0, g.hambre - dt * 0.15); g.sed = Math.max(0, g.sed - dt * 0.22);
    if (g.hambre <= 0 || g.sed <= 0) g.salud -= dt * 0.5;
    if (g.salud <= 0) { morir(a, e, g, 'el hambre y la sed', ev); continue; }
    g.espera -= dt;
    if (g.espera > 0) continue;
    g.espera = 0.35 / (0.8 + t.stats.agilidad / 40) * (a.noche ? 1.6 : 1);
    // beber / comer si está al lado
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = a.mapa[idx(g.x + dx, g.y + dy)];
      if (c === 'agua') g.sed = 100;
      if (c === 'bayas' && g.hambre < 60) g.hambre = Math.min(100, g.hambre + 30);
    }
    const sup = a.suministros.findIndex((s) => s.x === g.x && s.y === g.y);
    if (sup >= 0) { const o = a.suministros[sup].o; if (o === 'cuchillo') g.arma = 4; else if (o === 'honda') g.arma = Math.max(g.arma, 3); else g.hambre = Math.min(100, g.hambre + 20); a.suministros.splice(sup, 1); }
    // objetivo
    let obj: [number, number] | null = null;
    const otros = a.agentes.filter((o) => o.vivo && o !== g);
    const presa = t.caracter === 'agresivo' || (t.caracter === 'astuto' && g.arma >= 3)
      ? otros.filter((o) => !(o.id === 'jugador' && t.aliado) && !(ed.rivales.find((x) => x.id === o.id)?.aliado && t.aliado)).sort((p, q) => (Math.abs(p.x - g.x) + Math.abs(p.y - g.y)) - (Math.abs(q.x - g.x) + Math.abs(q.y - g.y)))[0]
      : undefined;
    const dp = presa ? Math.abs(presa.x - g.x) + Math.abs(presa.y - g.y) : 99;
    if (g.sed < 40) obj = cercano(a, g, 'agua');
    else if (g.hambre < 40) obj = cercano(a, g, 'bayas') ?? (a.suministros[0] ? [a.suministros[0].x, a.suministros[0].y] : null);
    else if (a.t < 40 && t.caracter !== 'cauto' && a.suministros.length) { const s = a.suministros.reduce((b, s2) => (Math.abs(s2.x - g.x) + Math.abs(s2.y - g.y) < Math.abs(b.x - g.x) + Math.abs(b.y - g.y) ? s2 : b)); obj = [s.x, s.y]; }
    else if (presa && dp < (a.noche ? 5 : 9) && a.t > g.huyeHasta) obj = [presa.x, presa.y];
    else { if (!g.objetivo || (g.x === g.objetivo[0] && g.y === g.objetivo[1]) || r.chance(0.02)) g.objetivo = [r.int(2, AW - 3), r.int(2, AH - 3)]; obj = g.objetivo; }
    // pelea si está al lado de su presa
    if (presa && dp === 1 && a.t > g.huyeHasta) {
      if (presa.id === 'jugador') { ev.push({ tipo: 'encuentro', id: g.id, texto: `${t.nombre} (Distrito ${t.distrito}) se lanza contra ti.` }); g.huyeHasta = a.t + 6; continue; }
      pelearIA(a, e, g, presa, r, ev);
      continue;
    }
    if (obj) { const s = paso(a, g, obj[0], obj[1], (x, y) => ocupado(x, y, g)); if (s) { g.x = s[0]; g.y = s[1]; } }
  }

  // aliado que queda solo contigo
  const vv = vivos(a);
  if (j.vivo && vv.length === 2) {
    const otro = vv.find((g) => g.id !== 'jugador')!;
    const t = ed.rivales.find((x) => x.id === otro.id)!;
    if (t.aliado) { otro.vivo = false; a.registro.push(`${t.nombre} se retira`); ev.push({ tipo: 'retiro_aliado', id: otro.id, texto: `${t.nombre} deja caer su arma. «Hasta aquí. Sal tú de este bosque.» Se rinde ante las cámaras.` }); }
  }
  if (j.vivo && vivos(a).length === 1) { a.terminado = 'victoria'; ev.push({ tipo: 'victoria', texto: 'Suenan las trompetas. Eres el único tributo en pie.' }); }
  return ev;
}

function nombre(e: Estado, id: string) { return id === 'jugador' ? e.jugador.nombre : e.edicion!.rivales.find((t) => t.id === id)?.nombre ?? id; }

function morir(a: Arena, e: Estado, g: Agente, causa: string, ev: EventoArena[]) {
  g.vivo = false; g.salud = 0;
  a.muertosHoy.push(g.id); a.canones.push({ t: a.t, id: g.id }); e.edicion!.bajas.push(g.id);
  const t = e.edicion!.rivales.find((x) => x.id === g.id);
  a.registro.push(`${nombre(e, g.id)} cae (${causa})`);
  ev.push({ tipo: 'canon', id: g.id, texto: `Suena un cañonazo. ${t ? `${t.nombre}, del Distrito ${t.distrito}` : 'Alguien'} ha caído.` });
}

function pelearIA(a: Arena, e: Estado, g: Agente, o: Agente, r: Rng, ev: EventoArena[]) {
  const tg = e.edicion!.rivales.find((x) => x.id === g.id)!, to = e.edicion!.rivales.find((x) => x.id === o.id)!;
  const pg = tg.stats.fuerza + g.arma * 2 + r.int(0, 8), po = to.stats.fuerza + o.arma * 2 + r.int(0, 8);
  const [gana, pierde] = pg >= po ? [g, o] : [o, g];
  pierde.salud -= 35 + r.int(0, 30);
  gana.salud -= r.int(0, 15);
  if (pierde.salud <= 0) morir(a, e, pierde, `a manos de ${nombre(e, gana.id)}`, ev);
  else pierde.huyeHasta = a.t + 12;
  gana.huyeHasta = a.t + 4;
}

/** Ataques entre el jugador y un tributo, resueltos por el combate por turnos. */
export function aplicarDanoAgente(a: Arena, e: Estado, id: string, dano: number): EventoArena[] {
  const ev: EventoArena[] = [];
  const g = agente(a, id);
  g.salud -= dano;
  if (g.salud <= 0 && g.vivo) morir(a, e, g, `a manos de ${e.jugador.nombre}`, ev);
  return ev;
}

export function vecinoAgua(a: Arena, x: number, y: number) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => a.mapa[idx(x + dx, y + dy)] === 'agua'); }
export function vecinoBayas(a: Arena, x: number, y: number): [number, number] | null {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) if (a.mapa[idx(x + dx, y + dy)] === 'bayas') return [x + dx, y + dy];
  return null;
}
export const TIEMPOS = { DIA_S, NOCHE_S };
export type { Tributo };
