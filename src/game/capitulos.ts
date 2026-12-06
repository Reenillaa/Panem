// Capítulos después del 12: un mismo motor para cada distrito, alimentado por src/game/distritos.ts.
// Al llegar se guarda un resumen del distrito anterior y se genera, con la semilla, la gente, el
// conflicto (plantilla + participantes + causa + plazos), un encargo, las tiendas y el obstáculo.
// Resolver el conflicto (de una de sus dos formas, o dejar que pase el plazo) abre el Ayuntamiento;
// entrar en él activa la Cosecha. Sin DOM: lo usan el juego y la simulación de pruebas.
import { derive, Rng } from '../core/rng';
import { NOMBRES, OBJETOS, ObjetoId } from './datos';
import { vecinoAleatorio } from './aspecto';
import type { Estado, Npc, Recado } from './estado';
import { faseAbs } from './estado';
import { DISTRITOS, DefDistrito, Plantilla, Efectos, Requisito, Salida, nombreDistrito, siguienteDistrito } from './distritos';
import type { Dialogo, Linea, Opcion, Resultado, Aviso } from './historia';
import { nota, dar, tiene, npc, porRol, plazoTexto } from './historia';

export const distritoDe = (e: Estado) => e.distrito ?? 12;
export const enDistrito = (e: Estado) => distritoDe(e) !== 12;
export const defDe = (e: Estado): DefDistrito => DISTRITOS[distritoDe(e)];
/** Explorando el distrito actual (ni Cosecha ni edición ni regreso). */
export const explorando = (e: Estado) => e.capitulo === 'd12' || e.capitulo === 'distrito';
export const plantilla = (e: Estado): Plantilla => defDe(e).conflictos.find((p) => p.id === e.conflicto.plantilla)!;

const d = (estilo: 'C' | 'A', lineas: Linea[], opciones?: Opcion[]): Dialogo => ({ estilo, lineas, opciones });
const nom = (e: Estado, id: string) => npc(e, id).nombre;
const vinc = (e: Estado, id: string, dv: number) => { e.vinculos[id] = Math.max(-3, Math.min(3, (e.vinculos[id] ?? 0) + dv)); };
const rep = (e: Estado, k: keyof Estado['reputacion'], dv: number) => { e.reputacion[k] = Math.max(-5, Math.min(5, e.reputacion[k] + dv)); };

/** Texto de la plantilla con los nombres de las partes. */
function rellenar(e: Estado, t: string) {
  const p = e.conflicto.participantes;
  return t.replace(/\{(a|b|arbitro|joven)\}/g, (_, k) => (p[k] ? nom(e, p[k]) : k));
}

// =================================================================================================
// LLEGADA
// =================================================================================================
export function viajar(e: Estado, n: number) {
  const D = DISTRITOS[n];
  // resumen del distrito que se deja (lo que se recuerda en el diario y en los regresos)
  (e.pasado ??= []).push({
    n: distritoDe(e), familia: e.conflicto.plantilla ?? e.conflicto.familia, desenlace: e.conflicto.desenlace ?? 'fallo',
    companero: e.edicion ? (e.npcs.find((x) => x.id === e.edicion!.companero)?.nombre ?? '') : '',
    reputacion: { ...e.reputacion },
  });
  const rp = derive(e.semilla, `d${n}:poblacion`);
  const usados = new Set<string>([e.jugador.nombre, ...e.npcs.map((x) => x.nombre)]);
  const npcs: Npc[] = D.poblacion.map((p, i) => {
    const look = vecinoAleatorio(rp, { mayor: p.mayor, telas: D.telas });
    let nombre = ''; do nombre = rp.pick(NOMBRES); while (usados.has(nombre) && usados.size < NOMBRES.length); usados.add(nombre);
    const casa = Number((p.rutina[3].match(/casa\d+_(\d+)/) ?? [])[1] ?? i % 7);
    const x: Npc = { id: `d${n}_${p.rol}_${i}`, nombre, rol: p.rol, joven: !!p.joven, look: { base: look.base, aspecto: look.aspecto }, rutina: [...p.rutina], papeletas: p.joven ? rp.int(1, 6) : 0, presente: true, casa };
    (x as any).apellido = rp.pick(D.apellidos);
    return x;
  });
  e.npcs = npcs;
  e.distrito = n;
  e.capitulo = 'distrito';
  e.edicion = undefined; e.obstaculo = undefined;
  // las marcas del distrito anterior se quedan en su resumen; solo viajan las personales
  const guardar = ['regalo_familia'];
  e.flags = Object.fromEntries(Object.entries(e.flags).filter(([k]) => guardar.includes(k)));

  // conflicto
  const rc = derive(e.semilla, `d${n}:conflicto`);
  const P = rc.pick(D.conflictos);
  const adultos = npcs.filter((x) => x.rol === 'vecino' && !x.joven);
  const jovenes = npcs.filter((x) => x.joven);
  const part: Record<string, string> = {};
  const elegirRol = (rol: string) => (rol === 'vecino' ? rc.pick(adultos) : npcs.find((x) => x.rol === rol)!);
  const a = elegirRol(P.partes.a); part.a = a.id;
  part.b = elegirRol(P.partes.b).id;
  part.arbitro = elegirRol(P.partes.arbitro).id;
  if (P.familiaJoven) { const j = rc.pick(jovenes); (j as any).apellido = (a as any).apellido; j.casa = a.casa; part.joven = j.id; }
  const ahora = faseAbs(e);
  e.conflicto = { familia: 'distrito', plantilla: P.id, causa: rc.int(0, P.intro.length - 1), participantes: part, empeora: ahora + P.plazo - 3, limite: ahora + P.plazo, pasos: {} };

  // un encargo de la tienda (paquete) con plazo
  const rr = derive(e.semilla, `d${n}:recados`);
  const tendero = npcs.find((x) => x.rol === 'tendero' || x.rol === 'comerciante')!;
  const para = rr.pick(npcs.filter((x) => x.rol === 'vecino' && x.id !== part.a));
  e.recados = [{ id: 'paquete', de: tendero.id, para: para.id, limite: ahora + 7, estado: 'pendiente', recompensa: 4 } as Recado];
  e.stock = stockDistrito(e, D, 0);

  e.jugador.mapa = D.mapa; [e.jugador.x, e.jugador.y, e.jugador.dir] = D.entrada;
  e.necesidades = { salud: Math.max(e.necesidades.salud, 80), hambre: 80, sed: 80, energia: 90 };
  nota(e, `Llegas a ${nombreDistrito(n)} (${D.sector}).`);
  nota(e, rellenar(e, P.intro[e.conflicto.causa]));
}

function stockDistrito(e: Estado, D: DefDistrito, dia: number): Estado['stock'] {
  const r = derive(e.semilla, `d${D.n}:tiendas:${dia}`);
  return Object.fromEntries(Object.entries(D.tiendas).map(([id, t]) => [id, Object.fromEntries(Object.entries(t.stock).map(([o, [a, b]]) => [o, r.int(a, b)]))]));
}

/** Reposición de cada mañana. */
export function reponer(e: Estado) {
  const fresh = stockDistrito(e, defDe(e), e.dia);
  for (const [t, s] of Object.entries(fresh)) e.stock[t] = { ...s };
}

// =================================================================================================
// CONFLICTO
// =================================================================================================
const pistasVistas = (e: Estado) => Object.keys(e.conflicto.pasos).filter((k) => k.startsWith('pista_') && e.conflicto.pasos[k]).length;

function cumple(e: Estado, q?: Requisito): boolean {
  if (!q) return true;
  if (q.pistas && pistasVistas(e) < q.pistas) return false;
  if (q.pasos && !q.pasos.every((p) => e.conflicto.pasos[p])) return false;
  if (q.objeto && !tiene(e, q.objeto)) return false;
  if (q.monedas && e.monedas < q.monedas) return false;
  if (q.stat && e.stats[q.stat[0]] < q.stat[1]) return false;
  if (q.vecinos !== undefined && e.reputacion.vecinos < q.vecinos) return false;
  return true;
}

function aplicar(e: Estado, f: Efectos) {
  const p = e.conflicto.participantes;
  if (f.vecinos) rep(e, 'vecinos', f.vecinos);
  if (f.autoridad) rep(e, 'autoridad', f.autoridad);
  if (f.a) { vinc(e, p.a, f.a); if (p.joven) vinc(e, p.joven, f.a); }
  if (f.b) vinc(e, p.b, f.b);
  if (f.arbitro) vinc(e, p.arbitro, f.arbitro);
  if (f.monedas) e.monedas += f.monedas;
  if (f.papeletas) { const id = f.papeletas[0] === 'a' ? (p.joven ?? p.a) : p.b; const n = npc(e, id); if (n.joven) n.papeletas += f.papeletas[1]; }
  if (f.flag) e.flags[f.flag] = true;
  if (f.quitar) dar(e, f.quitar, -1);
  if (f.dar) dar(e, f.dar);
}

function resolverD(e: Estado, des: 'A' | 'B' | 'fallo', s: { texto: string; efectos: Efectos }) {
  const c = e.conflicto;
  c.desenlace = des; c.resueltoEn = faseAbs(e);
  aplicar(e, s.efectos);
  nota(e, rellenar(e, s.texto));
  e.flags.ayto_abierto = true;
  nota(e, 'El Ayuntamiento abre sus puertas: el alcalde quiere ver a todo el mundo. Entrar es empezar la Cosecha.');
}

/** Avance del tiempo: empeora y, si se acaba el plazo, el conflicto se cierra solo (con su salida). */
export function avanzarD(e: Estado, out: Aviso[]) {
  const c = e.conflicto, P = plantilla(e), t = faseAbs(e);
  if (e.fase === 0) reponer(e);
  if (c.desenlace) return;
  if (t === c.empeora) { const tx = rellenar(e, P.empeora); c.pasos.empeorado = true; nota(e, tx); out.push({ texto: tx, tipo: 'historia' }); }
  if (t >= c.limite) { resolverD(e, 'fallo', P.fallo); out.push({ texto: rellenar(e, P.fallo.texto), tipo: 'historia' }); }
}

// =================================================================================================
// HABLAR
// =================================================================================================
export function hablarD(e: Estado, id: string, ofrece?: Recado): Dialogo {
  const n = npc(e, id), c = e.conflicto, p = c.participantes, P = plantilla(e), D = defDe(e);
  const yo = (texto: string): Linea => ({ quien: id, texto });
  const v = e.vinculos[id] ?? 0;
  const papel = (['a', 'b', 'arbitro'] as const).find((k) => p[k] === id);

  // alcalde: árbitro del conflicto y, después, la Cosecha
  if (n.rol === 'alcalde') {
    if (c.desenlace) {
      const juicio = c.desenlace === 'fallo' ? 'Lo que pasó ya no tiene arreglo. Al menos no estorbaste.' : rellenar(e, P.opciones[c.desenlace].juicio);
      return d('A', [yo(juicio), yo(`Has llegado a tiempo para la Cosecha del ${D.n}. Con los que vienen de fuera también se sortea.`)],
        [{ texto: 'Que empiece la Cosecha', accion: 'd_cosecha' }, { texto: 'Todavía no', accion: 'nada' }]);
    }
  }
  // partes del conflicto
  if (!c.desenlace && papel) {
    const pista = P.pistas.find((x) => x.de === papel);
    const primera = !c.pasos[`pista_${papel}`];
    const l: Linea[] = [];
    if (primera && papel === 'a') l.push(yo(rellenar(e, P.intro[c.causa])));
    if (pista) l.push(yo(rellenar(e, primera ? pista.texto : P.espera[papel])));
    const op: Opcion[] = [];
    if (primera) op.push({ texto: 'Entendido', accion: `d_pista:${papel}` });
    if (papel === 'arbitro') {
      for (const k of ['A', 'B'] as const) {
        const s: Salida = P.opciones[k];
        op.push({ texto: rellenar(e, s.boton), accion: `d_opcion:${k}`, bloqueada: cumple(e, s.requisito) ? undefined : s.bloqueo ?? 'Aún no' });
      }
      op.push({ texto: 'Luego', accion: primera ? `d_pista:${papel}` : 'nada' });
    }
    return d(primera ? 'A' : 'C', l, op.length ? op : undefined);
  }
  // secuelas
  if (c.desenlace && papel && papel !== 'arbitro') {
    const bien = (e.vinculos[id] ?? 0) > 0;
    return d('C', [yo(bien ? 'No olvidaré lo que hiciste por nosotros.' : c.desenlace === 'fallo' ? 'Nadie llegó a tiempo. Como siempre.' : 'Ya tienes lo que querías. Déjanos en paz.')]);
  }
  if (c.desenlace && id === p.joven) return d('C', [yo((e.vinculos[id] ?? 0) > 0 ? 'Gracias por lo de mi familia. De verdad.' : 'Ahora tenemos más papeletas en la urna. Gracias por nada.')]);

  // oficios
  const op: Opcion[] = [];
  const l: Linea[] = [];
  const tienda = Object.entries(D.tiendas).find(([, t]) => t.rol === n.rol)?.[0];
  const trabajos = Object.entries(D.trabajos).filter(([, t]) => t.jefe === n.rol);
  const r = new Rng(`${e.semilla}:${id}:${e.dia}:${e.fase}`);
  const charla = D.charla[n.rol] ?? D.charla.vecino ?? ['…'];
  if (n.rol === 'enfermera' || n.rol === 'veterinario') {
    const vet = n.rol === 'veterinario';
    l.push(yo(e.necesidades.salud < 100 ? (vet ? 'Curo vacas, pero un rasguño tuyo también sé coserlo (2 monedas).' : 'Te veo mala cara. Puedo curarte (2 monedas).') : r.pick(vet ? charla : ['Vendas, ungüentos y, si hay suerte, algún botiquín.', 'Si traes hierbas, te las compro.'])));
    op.push({ texto: 'Curarme (2)', accion: 'curar', bloqueada: e.monedas >= 2 ? undefined : 'Sin monedas' });
  } else if (n.rol === 'mentor' && e.flags.ayto_abierto) l.push(yo('Si te toca, busca agua antes que pelea. Eso es todo lo que sé.'));
  else if (n.rol === 'agente' && e.flags.ayto_abierto) l.push(yo('El Ayuntamiento está abierto. Quien entre, entra en la Cosecha.'));
  else l.push(yo(r.pick(charla)));
  if (tienda) op.push({ texto: D.tiendas[tienda].nombre, accion: `tienda:${tienda}` });
  for (const [tid, t] of trabajos) op.push({ texto: `${t.nombre} (+${t.pago})`, accion: `d_trabajo:${tid}`, bloqueada: e.necesidades.energia >= 15 ? undefined : 'Estás sin fuerzas' });
  if (ofrece) { l.push(yo(`Lleva esto a ${nom(e, ofrece.para!)} antes del ${plazoTexto(ofrece.limite)}. Sin abrirlo. ${ofrece.recompensa} monedas.`)); op.push({ texto: 'Acepto el encargo', accion: `recado_aceptar:${ofrece.id}` }); }
  if (n.rol === 'ferroviario') l.push(yo(e.capitulo === 'regreso' ? 'Ya hay servicio hacia el siguiente distrito, si tienes con qué pagar el paso.' : 'Sin edición ganada, nadie sale hacia el siguiente distrito. Órdenes.'));
  if (v >= 2) l.push(yo('Por cierto: gracias. Aquí se sabe lo que hiciste.'));
  if (v <= -2 && !tienda) return d('C', [yo('No tengo nada que hablar contigo.')]);
  if (op.length) op.push({ texto: 'Adiós', accion: 'nada' });
  return d('C', l, op.length ? op : undefined);
}

// =================================================================================================
// ACCIONES
// =================================================================================================
export function elegirD(e: Estado, accion: string, out: Resultado): Resultado {
  const [a, arg] = accion.split(':');
  const c = e.conflicto, P = plantilla(e);
  switch (a) {
    case 'd_pista': {
      c.pasos[`pista_${arg}`] = true;
      const quien = c.participantes[arg];
      nota(e, `${nom(e, quien)}: «${rellenar(e, P.pistas.find((x) => x.de === arg)!.texto)}»`);
      out.avisos.push({ texto: 'Pista anotada en el diario', tipo: 'recado' });
      break;
    }
    case 'd_opcion': {
      const k = arg as 'A' | 'B', s = P.opciones[k];
      if (c.desenlace || !cumple(e, s.requisito)) break;
      resolverD(e, k, s);
      out.dialogo = d('A', [{ quien: c.participantes.arbitro, texto: rellenar(e, s.texto) }, { quien: c.participantes.arbitro, texto: 'Pasa por el Ayuntamiento cuando quieras. Pero ojo: entrar es empezar la Cosecha.' }]);
      break;
    }
    case 'd_trabajo': out.minijuego = 'trabajo'; (out as any).arg = arg; break;
    case 'd_accion': {
      const ac = P.acciones.find((x) => x.paso === arg)!;
      if (ac.trabajo) { out.minijuego = 'trabajo'; (out as any).arg = `${ac.trabajo}:${ac.paso}`; break; }
      if (ac.requiere?.objeto) dar(e, ac.requiere.objeto, -1);
      c.pasos[ac.paso] = true; nota(e, ac.hecho ?? ac.texto);
      out.dialogo = d('A', [{ quien: 'narrador', texto: ac.hecho ?? ac.texto }]);
      break;
    }
    case 'd_cosecha': out.escena = 'cosecha'; break;
  }
  return out;
}

/** Resultado de un trabajo del distrito (calidad 0..1). arg = id[:paso del conflicto]. */
export function finTrabajoD(e: Estado, arg: string, calidad: number, avanzar: (n: number) => Aviso[]): Resultado {
  const out: Resultado = { avisos: [] };
  const [id, paso] = arg.split(':');
  const t = defDe(e).trabajos[id];
  e.necesidades.energia = Math.max(0, e.necesidades.energia - 18);
  if (paso === 'llave') {
    // turno a cambio de la llave de la aguja (obstáculo del regreso)
    if (calidad >= 0.35) { dar(e, 'llave_aguja'); nota(e, `${t.nombre}: el capataz te da la llave de la aguja por el turno.`); out.dialogo = d('C', [{ quien: porRol(e, 'capataz').id, texto: 'Buen turno. Toma la llave: la aguja está junto al andén.' }]); }
    else out.dialogo = d('C', [{ quien: porRol(e, 'capataz').id, texto: 'Así no. Vuelve cuando tengas las manos más firmes.' }]);
    avanzar(1).forEach((x) => out.avisos.push(x));
    return out;
  }
  if (paso) {
    if (calidad >= 0.35) {
      e.conflicto.pasos[paso] = true;
      const ac = plantilla(e).acciones.find((x) => x.paso === paso)!;
      nota(e, ac.hecho ?? ac.texto);
      out.dialogo = d('A', [{ quien: 'narrador', texto: ac.hecho ?? ac.texto }]);
    } else out.dialogo = d('C', [{ quien: 'narrador', texto: 'La rueda se atasca. Habrá que intentarlo otra vez.' }]);
    avanzar(1).forEach((x) => out.avisos.push(x));
    return out;
  }
  const pago = Math.max(1, Math.round(t.pago * (0.4 + calidad * 0.8)));
  e.monedas += pago;
  if (calidad > 0.7) e.stats[t.stat] += 1;
  avanzar(1).forEach((x) => out.avisos.push(x));
  nota(e, `${t.nombre}: +${pago} monedas.`);
  out.dialogo = d('C', [{ quien: porRol(e, t.jefe).id, texto: `${pago} monedas. ${calidad > 0.7 ? 'Así da gusto.' : 'Se puede hacer mejor.'}` }]);
  return out;
}

// =================================================================================================
// USAR (objetos del mapa)
// =================================================================================================
export function usarD(e: Estado, uso: string): Resultado | null {
  const out: Resultado = { avisos: [] };
  const narr = (texto: string, estilo: 'C' | 'A' = 'A') => { out.dialogo = d(estilo, [{ quien: 'narrador', texto }]); };
  const c = e.conflicto, P = plantilla(e), D = defDe(e);
  const [u, arg] = uso.split(':');
  // pistas y acciones del conflicto
  const obs = P.observar.filter((o) => o.uso === u), acs = P.acciones.filter((x) => x.uso === u);
  if ((obs.length || acs.length) && !c.desenlace && e.capitulo !== 'regreso') {
    const l: Linea[] = [];
    for (const o of obs) {
      if (!c.pasos[`pista_${u}`]) { c.pasos[`pista_${u}`] = true; nota(e, rellenar(e, o.texto)); out.avisos.push({ texto: 'Pista anotada en el diario', tipo: 'recado' }); }
      l.push({ quien: 'narrador', texto: rellenar(e, o.texto) });
    }
    const op: Opcion[] = [];
    for (const ac of acs) {
      if (c.pasos[ac.paso]) continue;
      const noche = ac.noche && e.fase !== 3;
      op.push({ texto: ac.texto, accion: `d_accion:${ac.paso}`, bloqueada: noche ? 'Solo de noche, sin el guarda' : cumple(e, ac.requiere) ? undefined : ac.bloqueo });
    }
    if (op.length) op.push({ texto: 'Dejarlo', accion: 'nada' });
    out.dialogo = d('A', l.length ? l : [{ quien: 'narrador', texto: acs[0].texto }], op.length ? op : undefined);
    return out;
  }
  switch (u) {
    case 'trabajo': {
      const t = D.trabajos[arg];
      out.dialogo = d('C', [{ quien: 'narrador', texto: `${t.nombre}. ${t.hecho}.` }], [{ texto: `Trabajar (+${t.pago})`, accion: `d_trabajo:${arg}`, bloqueada: e.necesidades.energia >= 15 ? undefined : 'Estás sin fuerzas' }, { texto: 'No', accion: 'nada' }]);
      return out;
    }
    case 'tablon': out.dialogo = d('A', D.tablon.map((t) => ({ quien: 'tablon', texto: t }))); return out;
    case 'puerta_ayto': {
      if (e.capitulo === 'regreso') { (out as any).viaje = 'ayto'; return out; }
      if (!e.flags.ayto_abierto) { narr('Cerrado. Un cartel: «Preparativos de la Cosecha. Prohibido el paso».'); return out; }
      out.dialogo = d('A', [{ quien: 'narrador', texto: 'Las puertas del Ayuntamiento están abiertas. Dentro esperan las urnas: si entras, empieza la Cosecha.' }],
        [{ texto: 'Entrar (empieza la Cosecha)', accion: 'd_cosecha' }, { texto: 'Todavía no', accion: 'nada' }]);
      return out;
    }
    case 'pozo': e.necesidades.sed = 100; narr('Sacas un cubo del pozo. Agua fría que sabe a piedra y a raíces.', 'C'); return out;
    case 'abrevadero': e.necesidades.sed = 100; narr('Bombeas el abrevadero y bebes del caño antes que las vacas. Agua de pozo, helada.', 'C'); return out;
    case 'estacion': narr(e.capitulo === 'regreso' ? 'El andén. El tren hacia el siguiente distrito espera a que se abra el paso.' : D.anden); return out;
  }
  // lo que se coge a escondidas (naranjas en el 11, leche en el 10)
  const H = D.hurto;
  if (H && u === H.uso) {
    const k = `${u}_${arg}_${e.dia}`;
    if (e.flags[k]) { narr(H.vacio, 'C'); return out; }
    e.flags[k] = true;
    if (e.fase === 3 || new Rng(`${e.semilla}:${k}`).chance(0.6)) { dar(e, H.objeto); narr(H.texto.replace('{n}', String(e.inventario[H.objeto])), 'C'); }
    else { rep(e, 'autoridad', -1); narr(H.pillado, 'C'); }
    return out;
  }
  const cur = D.curiosidades?.[u];
  if (cur) { narr(cur, 'C'); return out; }
  return null;
}

/** Lo que se ve distinto en el distrito según el conflicto y la fase del capítulo (mapas y pruebas). */
export function visibleDistrito(e: Estado) {
  const c = e.conflicto, f = e.flags, agua = c.plantilla === 'agua', plaga = c.plantilla === 'plaga';
  const seco = agua && !f.agua_turnos && !c.pasos.compuerta_abierta;
  return {
    seco,
    mustio: seco && (!!c.pasos.empeorado || !!c.desenlace),
    candado: seco,
    enfermos: plaga && !f.plaga_curada && !f.plaga_quemada,
    quemados: !!f.plaga_quemada,
    verjaAbierta: !!f.verja_abierta,
    tarima: e.capitulo === 'cosecha' || (!!f.ayto_abierto && e.capitulo === 'distrito'),
    // Distrito 10: la vaca que tose, el corral vacío tras el sacrificio, la valla del prado comunal
    vacaEnferma: c.plantilla === 'fiebre' && !c.pasos.vaca_tratada && !f.fiebre_curada && !f.fiebre_sacrificio,
    sacrificio: !!f.fiebre_sacrificio,
    vallaPrado: c.plantilla === 'pasto' && !f.pasto_comun,
    // Distrito 9: la parcela con roya (segada o quemada), los sacos repartidos y el aviso de deudor
    roya: c.plantilla === 'roya' && !c.pasos.roya_segada && !f.roya_segada && !f.roya_quemada,
    royaSegada: !!c.pasos.roya_segada || !!f.roya_segada,
    royaQuemada: !!f.roya_quemada,
    sacosReparto: !!f.silo_bascula,
    deudor: !!f.silo_multa || (c.plantilla === 'silo' && !!c.pasos.empeorado && !c.desenlace),
  };
}

/** Texto del destino del regreso. */
export function regresoTexto(e: Estado) { return nombreDistrito(siguienteDistrito(distritoDe(e))); }
export function precioD(e: Estado, o: ObjetoId) { return OBJETOS[o].precio; }
