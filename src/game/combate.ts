// Encuentros en la arena: hablar, evitar o luchar. El combate es por turnos y el golpe
// depende de un minijuego de precisión (barra con zona buena), que entra como `precision` 0..1.
import type { Rng } from '../core/rng';
import type { Estado, Tributo } from './estado';
import { OBJETOS, ObjetoId } from './datos';

export interface Combate {
  rival: string;
  saludRival: number;
  turno: number;
  defendiendo: boolean;
  log: string[];
  fin?: 'gana' | 'pierde' | 'huye' | 'paz';
}

export function armaJugador(e: Estado): number {
  return Math.max(0, ...(['cuchillo', 'pico', 'honda'] as ObjetoId[]).filter((o) => (e.inventario[o] ?? 0) > 0).map((o) => OBJETOS[o].arma ?? 0));
}

export function empezar(rival: Tributo, saludRival: number): Combate {
  return { rival: rival.id, saludRival, turno: 1, defendiendo: false, log: [`${rival.nombre} se pone en guardia.`] };
}

/** Hablar antes de pelear: carisma y carácter. Puede acabar en paz o en alianza. */
export function hablarEncuentro(e: Estado, t: Tributo, r: Rng): 'paz' | 'alianza' | 'pelea' {
  if (t.aliado) return 'paz';
  const base = r.int(1, 20) + (e.stats.carisma - 10) + (t.caracter === 'amable' ? 6 : t.caracter === 'cauto' ? 3 : t.caracter === 'astuto' ? 1 : -4);
  if (base >= 18 && t.caracter !== 'agresivo') { t.aliado = true; return 'alianza'; }
  return base >= 11 ? 'paz' : 'pelea';
}

export function evitar(e: Estado, t: Tributo, r: Rng): boolean {
  return r.int(1, 20) + (e.stats.agilidad - t.stats.agilidad) >= 9;
}

function golpeRival(e: Estado, c: Combate, t: Tributo, armaRival: number, r: Rng): number {
  const acierto = r.int(1, 20) + (t.stats.agilidad - e.stats.agilidad) >= 9;
  if (!acierto) { c.log.push(`${t.nombre} falla.`); return 0; }
  let dano = Math.round(4 + t.stats.fuerza * 0.6 + armaRival * 2 + r.int(0, 5));
  if (c.defendiendo) dano = Math.round(dano * 0.45);
  c.log.push(`${t.nombre} te golpea (−${dano}).`);
  return dano;
}

/** Turno del jugador. precision: 0 (fallo) .. 1 (golpe perfecto). Devuelve el daño hecho y recibido. */
export function turno(e: Estado, c: Combate, t: Tributo, accion: 'atacar' | 'defender' | 'huir' | { objeto: ObjetoId }, precision: number, armaRival: number, r: Rng) {
  let hecho = 0, recibido = 0;
  c.defendiendo = false;
  if (accion === 'atacar') {
    const mult = precision < 0.15 ? 0 : precision < 0.5 ? 0.6 : precision < 0.85 ? 1 : 1.5;
    hecho = Math.round((5 + e.stats.fuerza * 0.8 + armaJugador(e) * 2.2) * mult);
    c.log.push(hecho ? `Golpeas${mult > 1 ? ' de lleno' : ''} (−${hecho}).` : 'Fallas el golpe.');
  } else if (accion === 'defender') {
    c.defendiendo = true; c.log.push('Te cubres.');
    e.necesidades.energia = Math.min(100, e.necesidades.energia + 5);
  } else if (accion === 'huir') {
    if (r.int(1, 20) + (e.stats.agilidad - t.stats.agilidad) >= 11) { c.fin = 'huye'; c.log.push('Escapas entre los árboles.'); return { hecho, recibido }; }
    c.log.push('No consigues escapar.');
  } else {
    const def = OBJETOS[accion.objeto];
    e.inventario[accion.objeto] = (e.inventario[accion.objeto] ?? 0) - 1;
    if (!e.inventario[accion.objeto]) delete e.inventario[accion.objeto];
    if (def.cura) e.necesidades.salud = Math.min(100, e.necesidades.salud + def.cura);
    if (def.comida) e.necesidades.hambre = Math.min(100, e.necesidades.hambre + def.comida);
    if (def.bebida) e.necesidades.sed = Math.min(100, e.necesidades.sed + def.bebida);
    c.log.push(`Usas ${def.nombre}.`);
  }
  c.saludRival -= hecho;
  if (c.saludRival <= 0) { c.fin = 'gana'; c.log.push(`${t.nombre} cae.`); return { hecho, recibido }; }
  recibido = golpeRival(e, c, t, armaRival, r);
  e.necesidades.salud = Math.max(0, e.necesidades.salud - recibido);
  if (e.necesidades.salud <= 0) { c.fin = 'pierde'; c.log.push('Todo se vuelve negro.'); }
  // los rivales heridos y no agresivos a veces huyen
  if (!c.fin && c.saludRival < 25 && t.caracter !== 'agresivo' && r.chance(0.4)) { c.fin = 'huye'; c.log.push(`${t.nombre} huye herido.`); }
  c.turno++;
  return { hecho, recibido };
}
