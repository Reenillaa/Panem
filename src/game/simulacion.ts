// Simulación sin pantalla del capítulo completo con una política de decisiones.
// Sirve para las pruebas de semillas: misma semilla + misma política = mismo resultado,
// y la política contraria cambia historia y consecuencias.
import { derive, Rng } from '../core/rng';
import type { Estado } from './estado';
import { nuevaPartida, hablar, elegir, usar, comprar, porRol, npc, avanzar, finTrabajo, eventosProgramados, visible, tiene } from './historia';
import { iniciarEdicion, hacerPrueba, hablarRival, preguntas, responder, exhibir, elegirObjeto, reintentar, victoria, PRUEBAS } from './edicion';
import { crearArena, tick, jugadorA, agente, vivos, vecinoAgua, vecinoBayas, idx, AW, AH, pisable, aplicarDanoAgente, paso as pasoArena } from './arena';
import { empezar, turno, hablarEncuentro, evitar } from './combate';
import { viajar, plantilla, defDe, enDistrito, visibleDistrito } from './capitulos';
import { OBJETOS } from './datos';

export type Politica = 'A' | 'B';

export interface Informe {
  semilla: string; politica: Politica;
  familia: string; causa: number; participantes: Record<string, string>;
  desenlace: string; visible: Record<string, unknown>;
  vinculos: Record<string, number>; reputacion: Estado['reputacion'];
  recados: string[]; companero: string; companeroAliado: boolean;
  patrocinadores: string[]; intentos: number; arena: string[];
  obstaculo: string; capitulo: string; diario: string[]; monedas: number;
}

function trabajarHasta(e: Estado, monedas: number) {
  let n = 0;
  while (e.monedas < monedas && n++ < 8) { e.necesidades.energia = Math.max(e.necesidades.energia, 50); finTrabajo(e, 'carbon', 0.8); eventosProgramados(e); }
}

export function simular(semilla: string, politica: Politica, origen = 'veta'): { e: Estado; informe: Informe } {
  const e = nuevaPartida(semilla, { nombre: 'Ceniza', origen, look: { base: 'a1', aspecto: {} }, mapa: 'casa', x: 4, y: 4, dir: 'down' });
  const c = e.conflicto, p = c.participantes;
  const di = (id: string) => hablar(e, id);
  // recados: aceptar los que se ofrecen
  for (const r of e.recados) { di(r.de); elegir(e, `recado_aceptar:${r.id}`); }
  // cumplir los recados sencillos
  for (const r of e.recados) {
    if (r.id === 'hierbas') { for (let k = 0; k < 3; k++) usar(e, `hierbas:${k}`); elegir(e, 'recado_entregar:hierbas'); }
    if (r.id === 'almuerzo' || r.id === 'paquete') elegir(e, `recado_entregar:${r.id}`);
  }
  // conflicto
  if (c.familia === 'derrumbe') {
    if (politica === 'A') {
      di(p.pariente); elegir(e, 'derrumbe_compromiso');
      trabajarHasta(e, 10);
      comprar(e, 'hob', 'lampara'); comprar(e, 'hob', 'pico');
      if (!c.desenlace) { usar(e, 'galeria'); for (const k of [0, 1, 2]) elegir(e, `escombro:${k}`); usar(e, 'victima'); }
    } else { di(p.capataz); elegir(e, 'derrumbe_sellar'); }
  } else if (c.familia === 'medicinas') {
    if (politica === 'A') { trabajarHasta(e, 8); comprar(e, 'hob', 'medicina'); if (tiene(e, 'medicina')) elegir(e, 'medicinas_entregar'); }
    else { trabajarHasta(e, 3); elegir(e, 'medicinas_solicitud'); }
  } else {
    if (politica === 'A') { trabajarHasta(e, 5); elegir(e, 'pan_pagar'); }
    else elegir(e, 'pan_cobrar');
  }
  // si aún no se ha resuelto (no alcanzó), deja pasar el tiempo hasta el límite
  let g = 0; while (!c.desenlace && g++ < 20) { avanzar(e, 1); eventosProgramados(e); }
  avanzar(e, 2); eventosProgramados(e);
  const vis = visible(e);
  // alcalde y Cosecha
  di(porRol(e, 'alcalde').id); elegir(e, 'alcalde_visto'); elegir(e, 'cosecha_ya');
  e.capitulo = 'cosecha';
  e.edicion = iniciarEdicion(e);
  e.capitulo = 'prep';
  const arenaLog = edicionYArena(e, semilla, politica);
  regresar(e);
  const ed = e.edicion!;
  const informe: Informe = {
    semilla, politica, familia: c.familia, causa: c.causa,
    participantes: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, npc(e, v).nombre])),
    desenlace: c.desenlace ?? '—', visible: { ...vis, p: undefined },
    vinculos: Object.fromEntries(Object.entries(e.vinculos).map(([k, v]) => [npc(e, k).nombre, v])),
    reputacion: { ...e.reputacion }, recados: e.recados.map((r) => `${r.id}:${r.estado}`),
    companero: npc(e, ed.companero).nombre, companeroAliado: !!ed.rivales.find((t) => t.npc)?.aliado,
    patrocinadores: ed.patrocinadores, intentos: ed.intentos + 1, arena: arenaLog,
    obstaculo: e.obstaculo ? `${e.obstaculo.tipo}:${e.obstaculo.resuelto ? 'resuelto' : 'pendiente'}` : '—',
    capitulo: e.capitulo, diario: e.diario.map((x) => `D${x.dia}F${x.fase} ${x.texto}`), monedas: e.monedas,
  };
  return { e, informe };
}

/** Preparación (con reintentos), arena y victoria; devuelve el registro de intentos. */
function edicionYArena(e: Estado, semilla: string, politica: Politica, etiqueta = 'sim'): string[] {
  const arenaLog: string[] = [];
  for (let intento = 0; intento < 4; intento++) {
    const rp = derive(semilla, `${etiqueta}:prep:${intento}`);
    const orden = politica === 'A' ? ['combate', 'punteria', 'agilidad', 'memoria'] : ['memoria', 'oratoria', 'punteria', 'combate'];
    for (const id of orden) hacerPrueba(e, id, 0.45 + rp.next() * 0.5);
    for (const t of e.edicion!.rivales) hablarRival(e, t.id);
    preguntas(e).forEach((q, i) => responder(e, i, politica === 'A' ? 0 : Math.min(q.respuestas.length - 1, 1)));
    exhibir(e, 0.55 + rp.next() * 0.4);
    elegirObjeto(e, politica === 'A' ? 'cuchillo' : 'botiquin');
    e.inventario[e.edicion!.objeto!] = (e.inventario[e.edicion!.objeto!] ?? 0) + 1;
    e.capitulo = 'arena';
    const res = arenaSinPantalla(e, rp);
    arenaLog.push(`intento ${intento + 1}: ${res} · ${(e as any)._arenaRegistro?.join('; ')}`);
    if (res === 'victoria') { victoria(e); break; }
    reintentar(e);
  }
  return arenaLog;
}

/** Regreso: resuelve el obstáculo con lo que haya y cruza la verja (fin del capítulo). */
function regresar(e: Estado) {
  if ((e.capitulo as string) !== 'regreso') return;
  const ob = e.obstaculo!;
  if (ob.tipo === 'guardia') elegir(e, e.monedas >= 6 ? 'obstaculo_pagar' : tiene(e, 'reloj') ? 'obstaculo_reloj' : 'obstaculo_carisma');
  if (ob.tipo === 'salvoconducto') elegir(e, e.reputacion.vecinos >= 1 ? 'obstaculo_vecinos' : e.monedas >= 5 ? 'obstaculo_tasa' : 'obstaculo_autoridad');
  if (ob.tipo === 'aguja') {
    if (enDistrito(e)) finTrabajo(e, `trabajo:${Object.keys(defDe(e).trabajos)[0]}:llave`, 0.8);
    else { finTrabajo(e, 'carbon', 0.8); elegir(e, 'obstaculo_llave'); }
    usar(e, 'aguja');
  }
  let k = 0; while (!ob.resuelto && k++ < 6) { e.monedas += 2; elegir(e, 'obstaculo_carisma'); }
  if (usar(e, 'verja').escena === 'fin_capitulo') (e as Estado).capitulo = 'completo';
}

export interface InformeDistrito {
  n: number; plantilla: string; desenlace: string; visible: Record<string, unknown>;
  reputacion: Estado['reputacion']; vinculos: Record<string, number>; intentos: number; arena: string[];
  obstaculo: string; capitulo: string; monedas: number; diario: string[]; flags: string[];
}

/** Sigue la partida en el distrito n (al bajar del tren): conflicto con la política dada, Cosecha, edición,
 *  arena y regreso hasta el tren. Mismo estado y misma política = mismo resultado. */
export function simularDistrito(e: Estado, politica: Politica, n: number): InformeDistrito {
  viajar(e, n);
  const c = e.conflicto, p = c.participantes, P = plantilla(e), D = defDe(e);
  const desde = e.diario.length;
  // encargo de la tienda
  for (const r of e.recados) { hablar(e, r.de); elegir(e, `recado_aceptar:${r.id}`); elegir(e, `recado_entregar:${r.id}`); }
  // pistas: las tres partes y lo que se puede observar
  for (const k of ['a', 'b', 'arbitro'] as const) { hablar(e, p[k]); elegir(e, `d_pista:${k}`); }
  for (const o of P.observar) usar(e, o.uso);
  const trabajar = (monedas: number) => {
    let k = 0; const t = Object.keys(D.trabajos)[0];
    while (e.monedas < monedas && k++ < 10) { e.necesidades.energia = Math.max(e.necesidades.energia, 50); finTrabajo(e, `trabajo:${t}`, 0.8); eventosProgramados(e); }
  };
  if (politica === 'A') {
    for (const ac of P.acciones) {
      if (c.desenlace || c.pasos[ac.paso]) continue;
      const o = ac.requiere?.objeto;
      if (o && !tiene(e, o)) {
        const tienda = Object.entries(D.tiendas).find(([, t]) => o in t.stock)?.[0];
        trabajar(OBJETOS[o].precio + 1);
        if (tienda) { if (!e.stock[tienda]?.[o]) e.stock[tienda] = { ...e.stock[tienda], [o]: 1 }; comprar(e, tienda, o); }
      }
      if (ac.noche) { let k = 0; while (e.fase !== 3 && k++ < 4) { avanzar(e, 1); eventosProgramados(e); } }
      const r = elegir(e, `d_accion:${ac.paso}`);
      if (r.minijuego === 'trabajo') finTrabajo(e, `trabajo:${(r as any).arg}`, 0.8);
    }
  }
  hablar(e, p.arbitro); elegir(e, `d_opcion:${politica}`);
  let g = 0; while (!c.desenlace && g++ < 20) { avanzar(e, 1); eventosProgramados(e); }
  const vis = visibleDistrito(e);
  // el Ayuntamiento abierto: entrar es la Cosecha
  const u = usar(e, 'puerta_ayto');
  const dentro = u.dialogo?.opciones?.some((x) => x.accion === 'd_cosecha');
  if (dentro) {
    e.flags.cosecha_ya = true; e.capitulo = 'cosecha';
    e.edicion = iniciarEdicion(e);
    e.capitulo = 'prep';
  }
  const arena = edicionYArena(e, e.semilla, politica, `d${n}`);
  regresar(e);
  return {
    n, plantilla: P.id, desenlace: c.desenlace ?? '—', visible: vis,
    reputacion: { ...e.reputacion }, vinculos: Object.fromEntries(Object.entries(e.vinculos).filter(([k]) => k.startsWith(`d${n}_`))),
    intentos: (e.edicion?.intentos ?? 0) + 1, arena,
    obstaculo: e.obstaculo ? `${e.obstaculo.tipo}:${e.obstaculo.resuelto ? 'resuelto' : 'pendiente'}` : '—',
    capitulo: e.capitulo, monedas: e.monedas, diario: e.diario.slice(desde).map((x) => `D${x.dia}F${x.fase} ${x.texto}`),
    flags: Object.keys(e.flags).filter((k) => e.flags[k]),
  };
}

/** El jugador juega solo: busca agua y comida, evita o pelea según su estado. */
function arenaSinPantalla(e: Estado, r: Rng): 'victoria' | 'derrota' {
  const a = crearArena(e);
  const ed = e.edicion!;
  const j = jugadorA(a);
  let espera = 0;
  for (let paso = 0; paso < 40000 && !a.terminado; paso++) {
    const evs = tick(a, e, 0.25, r);
    for (const ev of evs) {
      if (ev.tipo === 'regalo' && ev.objeto) e.inventario[ev.objeto] = (e.inventario[ev.objeto] ?? 0) + 1;
      if (ev.tipo === 'encuentro' && ev.id) {
        const t = ed.rivales.find((x) => x.id === ev.id)!;
        const g = agente(a, ev.id);
        const h = hablarEncuentro(e, t, r);
        if (h !== 'pelea') continue;
        if (e.necesidades.salud < 35 && evitar(e, t, r)) continue;
        const cb = empezar(t, g.salud);
        while (!cb.fin) {
          const acc = e.necesidades.salud < 40 && (e.inventario.venda || e.inventario.unguento || e.inventario.botiquin) ? { objeto: (e.inventario.botiquin ? 'botiquin' : e.inventario.unguento ? 'unguento' : 'venda') as any } : 'atacar' as const;
          const { hecho } = turno(e, cb, t, acc, 0.35 + r.next() * 0.6, g.arma, r);
          if (hecho) aplicarDanoAgente(a, e, t.id, hecho);
        }
        if (cb.fin === 'pierde') { j.vivo = false; a.terminado = 'derrota'; a.registro.push(`${e.jugador.nombre} cae ante ${t.nombre} (D${t.distrito}, ${t.caracter}, fuerza ${t.stats.fuerza}, arma ${g.arma}) con fuerza ${e.stats.fuerza}`); }
      }
    }
    if (a.terminado) break;
    // necesidades
    const n = e.necesidades;
    for (const o of ['pan', 'galleta', 'pan_nuez'] as const) if (n.hambre < 40 && e.inventario[o]) { e.inventario[o]!--; n.hambre = Math.min(100, n.hambre + 30); }
    if (n.sed < 40 && vecinoAgua(a, j.x, j.y)) n.sed = 100;
    const b = vecinoBayas(a, j.x, j.y); if (b && n.hambre < 70) n.hambre = Math.min(100, n.hambre + 25);
    const s = a.suministros.findIndex((x) => x.x === j.x && x.y === j.y);
    if (s >= 0) { const o = a.suministros[s].o; e.inventario[o] = (e.inventario[o] ?? 0) + 1; a.suministros.splice(s, 1); }
    espera -= 0.25;
    if (espera > 0) continue;
    espera = 0.3;
    // moverse: hacia agua si hay sed, hacia bayas si hay hambre, si no, deambular lejos de los vivos
    // objetivo: casilla pisable junto a agua o bayas, o un suministro
    const junto = (tipo: string): [number, number] | null => {
      let best: [number, number] | null = null, bd = 1e9;
      for (let y = 1; y < AH - 1; y++) for (let x = 1; x < AW - 1; x++) {
        if (!pisable(a.mapa[idx(x, y)])) continue;
        const ok = tipo === 'agua' ? vecinoAgua(a, x, y) : !!vecinoBayas(a, x, y);
        if (!ok) continue;
        const dd = Math.abs(x - j.x) + Math.abs(y - j.y);
        if (dd < bd) { bd = dd; best = [x, y]; }
      }
      return best;
    };
    let tgt: [number, number] | null = null;
    if (n.sed < 55) tgt = junto('agua'); else if (n.hambre < 55) tgt = junto('bayas');
    else if (a.suministros.length && a.t > 30) tgt = [a.suministros[0].x, a.suministros[0].y];
    if (!tgt && vivos(a).length <= 3) { const otro = vivos(a).filter((g) => g !== j)[0]; tgt = otro ? [otro.x, otro.y] : null; }
    if (!tgt) tgt = junto('agua');
    if (tgt) {
      const s2 = pasoArena(a, j, tgt[0], tgt[1], (x, y) => a.agentes.some((g) => g !== j && g.vivo && g.x === x && g.y === y));
      if (s2) { j.x = s2[0]; j.y = s2[1]; }
    }
  }
  (e as any)._arenaRegistro = a.registro;
  const res = a.terminado ?? 'derrota';
  ed.resultado = res;
  return res;
}
