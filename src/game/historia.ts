// Historia del capítulo 1 en el Distrito 12, generada con semilla.
// Población, conflicto (familia, participantes, causa, plazos), recados y tiendas salen de
// flujos derivados de la semilla. Las decisiones cambian el estado visible, los vínculos y las
// oportunidades, no solo el texto. Sin DOM: se usa igual en el juego y en la simulación de pruebas.
import { Rng, derive, CONTENT_VERSION } from '../core/rng';
import { OBJETOS, NOMBRES, APELLIDOS, ObjetoId, Fase, FASES, Stat } from './datos';
import { vecinoAleatorio, PELO, PIEL, TELA } from './aspecto';
import type { Estado, Npc, Rol, Conflicto, FamiliaConflicto, Recado, Desenlace } from './estado';
import { faseAbs } from './estado';
import { enDistrito, explorando, hablarD, elegirD, usarD, avanzarD, finTrabajoD, regresoTexto, defDe } from './capitulos';

// ---------------------------------------------------------------- diálogos
export interface Linea { quien: string; texto: string; }
export interface Opcion { texto: string; accion: string; bloqueada?: string; }
export interface Dialogo {
  lineas: Linea[];
  /** C: bocadillo junto al NPC (por defecto). A: caja crema abajo, para momentos de historia. */
  estilo: 'C' | 'A';
  opciones?: Opcion[];
  tienda?: string;
  minijuego?: 'carbon' | 'escombros' | 'horno' | 'trabajo';
  /** Al cerrar: escena especial (Cosecha, viaje...). */
  escena?: 'cosecha' | 'fin_capitulo';
}
const d = (estilo: 'C' | 'A', lineas: Linea[], opciones?: Opcion[]): Dialogo => ({ estilo, lineas, opciones });

// ---------------------------------------------------------------- creación
export const ORIGENES: Record<string, { nombre: string; texto: string; stats: Partial<Record<Stat, number>>; monedas: number }> = {
  veta: { nombre: 'La Veta', texto: 'Familia de mineros. Más fuerza.', stats: { fuerza: 3 }, monedas: 4 },
  comercio: { nombre: 'Calle de los comercios', texto: 'Creciste entre mostradores. Más carisma.', stats: { carisma: 3 }, monedas: 8 },
  pradera: { nombre: 'Borde de la Pradera', texto: 'Conoces la alambrada y el bosque. Más agilidad.', stats: { agilidad: 3 }, monedas: 5 },
  escuela: { nombre: 'Casa del maestro', texto: 'Lees todo lo que cae en tus manos. Más ingenio.', stats: { ingenio: 3 }, monedas: 5 },
};

function nombreCompleto(r: Rng, usados: Set<string>) {
  let n = '';
  do n = r.pick(NOMBRES); while (usados.has(n));
  usados.add(n);
  return n;
}

const RUTINAS_VECINO: [string, string, string, string][] = [
  ['veta_1', 'plaza_1', 'plaza_2', 'veta_1'],
  ['mina_1', 'estacion_1', 'estacion_2', 'veta_2'],
  ['pradera_1', 'pradera_2', 'veta_3', 'veta_3'],
  ['plaza_3', 'plaza_4', 'hob_in_1', 'veta_4'],
  ['veta_5', 'mina_2', 'estacion_3', 'veta_5'],
  ['plaza_5', 'veta_6', 'plaza_6', 'veta_6'],
  ['estacion_1', 'estacion_4', 'hob_1', 'hob_in_2'],
  ['veta_7', 'pradera_3', 'plaza_7', 'veta_7'],
  ['hob_1', 'plaza_8', 'pradera_1', 'veta_8'],
  ['veta_9', 'veta_9', 'plaza_9', 'veta_9'],
];

export function nuevaPartida(semilla: string, jugador: Estado['jugador']): Estado {
  const rp = derive(semilla, 'poblacion');
  const usados = new Set<string>([jugador.nombre]);
  const npcs: Npc[] = [];
  const add = (rol: Rol, rutina: [string, string, string, string], o: { joven?: boolean; mayor?: boolean; minero?: boolean } = {}) => {
    const look = vecinoAleatorio(rp, { mayor: o.mayor, minero: o.minero });
    const n: Npc = {
      id: `${rol}_${npcs.length}`, nombre: nombreCompleto(rp, usados), rol, joven: !!o.joven, look: { base: look.base, aspecto: look.aspecto },
      rutina, papeletas: o.joven ? rp.int(1, 6) : 0, presente: true, casa: 1 + (npcs.length % 11),
    };
    npcs.push(n);
    return n;
  };
  // familia del protagonista
  add('madre', ['casa_madre', 'casa_madre', 'casa_madre', 'casa_madre'], { mayor: rp.chance(0.3) });
  add('hermano', ['casa_hermano', 'pradera_2', 'casa_hermano', 'casa_hermano'], { joven: true });
  // oficios fijos
  add('panadero', ['panaderia_mostrador', 'panaderia_mostrador', 'panaderia_mostrador', 'panaderia_mostrador']);
  add('enfermera', ['clinica_mostrador', 'clinica_mostrador', 'clinica_mostrador', 'clinica_mostrador']);
  add('alcalde', ['justicia_mesa', 'justicia_mesa', 'justicia_mesa', 'justicia_mesa'], { mayor: true });
  add('agente', ['plaza_agente', 'plaza_agente', 'justicia_puerta', 'justicia_puerta']);
  add('capataz', ['estacion_capataz', 'estacion_capataz', 'estacion_capataz', 'veta_10'], { minero: true });
  add('comerciante', ['hob_in_mostrador', 'hob_in_mostrador', 'hob_in_mostrador', 'hob_in_mostrador']);
  add('mentor', ['hob_in_rincon', 'hob_in_rincon', 'hob_in_rincon', 'hob_in_rincon'], { mayor: true });
  // vecinos: la mitad jóvenes (entran en la urna)
  RUTINAS_VECINO.forEach((rut, i) => add(i < 4 ? 'minero' : 'vecino', rut, { joven: i >= 4, minero: i < 4 }));
  npcs[0].casa = 0; npcs[1].casa = 0;
  // apellidos por casa (solo texto)
  npcs.forEach((n) => { (n as any).apellido = rp.pick(APELLIDOS); });

  // conflicto
  const rc = derive(semilla, 'conflicto');
  const familia = rc.pick<FamiliaConflicto>(['derrumbe', 'medicinas', 'pan']);
  const adultos = npcs.filter((n) => (n.rol === 'minero' || n.rol === 'vecino') && !n.joven);
  const jovenes = npcs.filter((n) => n.joven && n.rol !== 'hermano');
  const p: Record<string, string> = {};
  const parejaFamiliar = () => { const a = rc.pick(adultos), j = rc.pick(jovenes); (j as any).apellido = (a as any).apellido; j.casa = a.casa; return [a, j]; };
  let causa = 0, empeora = 0, limite = 0;
  if (familia === 'derrumbe') {
    const [victima, pariente] = parejaFamiliar();
    p.victima = victima.id; p.pariente = pariente.id; p.capataz = npcs.find((n) => n.rol === 'capataz')!.id;
    victima.presente = false;           // atrapado en la galería
    pariente.rutina = ['mina_boca', 'mina_boca', 'mina_boca', `casa:${victima.id}`];
    causa = rc.int(0, 2); empeora = 7; limite = 6 + rc.int(0, 1) + 3; // día 1 noche / día 2
  } else if (familia === 'medicinas') {
    const [tutor, enfermo] = parejaFamiliar();
    p.tutor = tutor.id; p.enfermo = enfermo.id; p.enfermera = npcs.find((n) => n.rol === 'enfermera')!.id;
    causa = rc.int(0, 2);
    p.retiene = causa === 0 ? npcs.find((n) => n.rol === 'agente')!.id : npcs.find((n) => n.rol === 'comerciante')!.id;
    enfermo.rutina = ['clinica_camilla', 'clinica_camilla', 'clinica_camilla', 'clinica_camilla'];
    tutor.rutina = ['clinica_visita', 'clinica_visita', 'plaza_5', 'veta_6'];
    empeora = 9; limite = 11 + rc.int(0, 1);
  } else {
    const [deudor, hijo] = parejaFamiliar();
    p.deudor = deudor.id; p.hijo = hijo.id; p.panadero = npcs.find((n) => n.rol === 'panadero')!.id;
    deudor.rutina = ['panaderia_cola', 'plaza_2', `casa:${deudor.id}`, `casa:${deudor.id}`];
    causa = rc.int(0, 2); empeora = 8; limite = 10 + rc.int(0, 1);
  }
  const conflicto: Conflicto = { familia, causa, participantes: p, empeora, limite, pasos: {} };

  // recados con plazo (dos de cuatro)
  const rr = derive(semilla, 'recados');
  const madre = npcs[0], hermano = npcs[1];
  const enfermera = npcs.find((n) => n.rol === 'enfermera')!, comerciante = npcs.find((n) => n.rol === 'comerciante')!;
  const pool: Recado[] = [
    { id: 'almuerzo', de: madre.id, para: rr.pick(npcs.filter((n) => n.rol === 'minero' && n.presente)).id, limite: 5 + 1, estado: 'pendiente', recompensa: 2 },
    { id: 'hierbas', de: enfermera.id, limite: 4 + 3, estado: 'pendiente', recompensa: 3 },
    { id: 'paquete', de: comerciante.id, para: rr.pick(npcs.filter((n) => n.rol === 'vecino')).id, limite: 8 + 1, estado: 'pendiente', recompensa: 4 },
    { id: 'trampa', de: hermano.id, limite: 8 + 3, estado: 'pendiente', recompensa: 3 },
  ];
  const recados = rr.sample(pool, 2);

  const org = ORIGENES[jugador.origen] ?? ORIGENES.veta;
  const rs = derive(semilla, 'stats');
  const stats: Record<Stat, number> = { fuerza: 10 + rs.int(0, 2), agilidad: 10 + rs.int(0, 2), ingenio: 10 + rs.int(0, 2), carisma: 10 + rs.int(0, 2) };
  for (const [k, v] of Object.entries(org.stats)) stats[k as Stat] += v!;

  const e: Estado = {
    version: 1, contenido: CONTENT_VERSION, semilla,
    jugador: { ...jugador, mapa: 'casa', x: 4, y: 4, dir: 'down' },
    dia: 1, fase: 0, monedas: org.monedas, inventario: { pan: 1 },
    stats, necesidades: { salud: 100, hambre: 80, sed: 80, energia: 90 },
    reputacion: { vecinos: 0, autoridad: 0, hob: 0 },
    vinculos: {}, npcs, conflicto, recados,
    stock: stockInicial(semilla, conflicto),
    flags: {}, diario: [], capitulo: 'd12', reloj: 0,
  };
  nota(e, introConflicto(e));
  return e;
}

function stockInicial(semilla: string, c: Conflicto): Estado['stock'] {
  const r = derive(semilla, 'tiendas');
  return {
    panaderia: { pan: 4 + r.int(0, 3), pan_nuez: 1 + r.int(0, 2), galleta: 6 + r.int(0, 4) },
    hob: { cuerda: r.int(1, 2), cuchillo: 1, lampara: 1 + r.int(0, 1), pico: 1, trampa: r.int(1, 3), pedernal: 1, queso: r.int(1, 3), ...(c.familia === 'medicinas' ? { medicina: 1 } : {}) },
    clinica: { venda: 3 + r.int(0, 2), unguento: 1 + r.int(0, 1) },
  };
}

// ---------------------------------------------------------------- utilidades
export const npc = (e: Estado, id: string) => e.npcs.find((n) => n.id === id)!;
export const porRol = (e: Estado, rol: Rol) => e.npcs.find((n) => n.rol === rol)!;
const nom = (e: Estado, id: string) => npc(e, id).nombre;
const vinc = (e: Estado, id: string, dv: number) => { e.vinculos[id] = Math.max(-3, Math.min(3, (e.vinculos[id] ?? 0) + dv)); };
const rep = (e: Estado, k: keyof Estado['reputacion'], dv: number) => { e.reputacion[k] = Math.max(-5, Math.min(5, e.reputacion[k] + dv)); };
export const tiene = (e: Estado, o: ObjetoId, n = 1) => (e.inventario[o] ?? 0) >= n;
export function dar(e: Estado, o: ObjetoId, n = 1) { e.inventario[o] = (e.inventario[o] ?? 0) + n; if (e.inventario[o]! <= 0) delete e.inventario[o]; }
export function nota(e: Estado, texto: string) { e.diario.push({ dia: e.dia, fase: e.fase, texto }); }
const P = (e: Estado) => e.conflicto.participantes;
const genero = (e: Estado, id: string) => (npc(e, id).look.base === 'melena' ? 'a' : 'o');

const CAUSAS: Record<FamiliaConflicto, string[]> = {
  distrito: [],
  derrumbe: [
    'Una viga podrida cedió en la galería tres durante el turno de noche.',
    'Una carga de barrenos mal medida hundió el techo de la galería tres.',
    'Doblaron el turno para llegar a la cuota y nadie revisó el entibado de la galería tres.',
  ],
  medicinas: [
    'El envío de medicinas está retenido en el Edificio de Justicia por un sello que falta.',
    'Las medicinas del último tren acabaron en el Hob: alguien las vende a precio de oro.',
    'El tren trajo la mitad de lo pedido y lo poco que llegó se reparte por turnos.',
  ],
  pan: [
    'perdió su turno en la mina y lleva semanas comprando al fiado',
    'cuida de un enfermo en casa y no ha podido trabajar',
    'pagó con fichas de trabajo que la Estación ya no acepta',
  ],
};

function introConflicto(e: Estado): string {
  const c = e.conflicto, p = c.participantes;
  if (c.familia === 'derrumbe') return `Suena la sirena de la mina. ${nom(e, p.victima)} está atrapad${genero(e, p.victima)} en la galería tres. ${CAUSAS.derrumbe[c.causa]}`;
  if (c.familia === 'medicinas') return `${nom(e, p.enfermo)} tiene fiebre alta y está en la clínica. ${CAUSAS.medicinas[c.causa]}`;
  return `El panadero amenaza con cortar el fiado a ${nom(e, p.deudor)}, que ${CAUSAS.pan[c.causa]}.`;
}

// ---------------------------------------------------------------- tiempo
export interface Aviso { texto: string; tipo: 'tiempo' | 'historia' | 'recado'; }

/** Avanza n fases. Aplica empeoramientos, plazos y caducidades. */
export function avanzar(e: Estado, n = 1): Aviso[] {
  const out: Aviso[] = [];
  for (let k = 0; k < n; k++) {
    e.fase = ((e.fase + 1) % 4) as Fase;
    if (e.fase === 0) e.dia++;
    if (e.fase === 0 && !enDistrito(e)) {
      // reposición de tiendas cada mañana
      const fresh = stockInicial(`${e.semilla}:${e.dia}`, e.conflicto);
      e.stock.panaderia = fresh.panaderia;
      if (!e.flags.hob_precintado) for (const [o, q] of Object.entries(fresh.hob)) if (o !== 'medicina') e.stock.hob[o as ObjetoId] = Math.max(e.stock.hob[o as ObjetoId] ?? 0, q!);
      if (e.flags.medicinas_llegan && e.dia >= (e.flags.medicinas_llegan as number)) mejoraEnfermo(e, out);
    }
    const t = faseAbs(e);
    out.push({ texto: `Día ${e.dia} · ${FASES[e.fase]}`, tipo: 'tiempo' });
    // necesidades en el 12 (suaves)
    e.necesidades.hambre = Math.max(0, e.necesidades.hambre - 8);
    e.necesidades.sed = Math.max(0, e.necesidades.sed - 6);
    e.necesidades.energia = Math.max(0, e.necesidades.energia - 6);
    const c = e.conflicto;
    if (enDistrito(e)) avanzarD(e, out);
    else if (!c.desenlace) {
      if (t === c.empeora) { const tx = empeorar(e); nota(e, tx); out.push({ texto: tx, tipo: 'historia' }); }
      if (t >= c.limite) { const tx = fallar(e); out.push({ texto: tx, tipo: 'historia' }); }
    }
    for (const r of e.recados) if ((r.estado === 'pendiente' || r.estado === 'aceptado') && t > r.limite) {
      r.estado = 'caducado';
      const tx = `Recado caducado: ${tituloRecado(e, r)}.`;
      if (r.de) vinc(e, r.de, r.estado === 'caducado' ? -1 : 0);
      nota(e, tx); out.push({ texto: tx, tipo: 'recado' });
    }
    // la Cosecha llega sola a la mañana siguiente del aviso del alcalde
    if (e.flags.cosecha_avisada && e.fase === 0 && e.capitulo === 'd12' && e.dia > (e.flags.cosecha_avisada as number)) {
      e.flags.cosecha_ya = true;
      out.push({ texto: 'Amanece el día de la Cosecha. Todo el distrito va a la plaza.', tipo: 'historia' });
    }
  }
  return out;
}

function empeorar(e: Estado): string {
  const c = e.conflicto, p = c.participantes;
  c.pasos.empeorado = true;
  if (c.familia === 'derrumbe') { e.flags.oferta_capataz = 8; return `Los golpes desde la galería tres suenan cada vez más débiles. El capataz sube su oferta para sellarla.`; }
  if (c.familia === 'medicinas') return `${nom(e, p.enfermo)} empeora. La enfermera ya no puede bajarle la fiebre con tisanas.`;
  return `El panadero ha avisado al agente: o paga ${nom(e, p.deudor)} hoy, o se le corta el fiado.`;
}

function fallar(e: Estado): string {
  const c = e.conflicto, p = c.participantes;
  c.desenlace = 'fallo'; c.resueltoEn = faseAbs(e);
  let tx = '';
  if (c.familia === 'derrumbe') {
    e.flags.galeria_sellada = true; e.flags.crespon = p.victima;
    vinc(e, p.pariente, -1); rep(e, 'vecinos', -1);
    npc(e, p.pariente).papeletas += 3;
    tx = `Han sellado la galería tres. Nadie llegó a tiempo. En la puerta de ${nom(e, p.pariente)} cuelga un crespón negro.`;
  } else if (c.familia === 'medicinas') {
    e.flags.enfermo_grave = true; vinc(e, p.tutor, -2); rep(e, 'vecinos', -1);
    tx = `${nom(e, p.enfermo)} sigue grave. Se lo llevan en el tren de la tarde a un hospital lejano.`;
    npc(e, p.enfermo).presente = false;
  } else {
    e.flags.sin_fiado = p.deudor; vinc(e, p.hijo, -2); rep(e, 'vecinos', -1);
    npc(e, p.hijo).papeletas += 4;
    tx = `El agente ha multado a ${nom(e, p.deudor)}. En su puerta clavan un aviso: «Sin fiado». Su familia pide teselas para comer.`;
  }
  nota(e, tx);
  convocar(e);
  return tx;
}

function resolver(e: Estado, des: Desenlace, tx: string) {
  e.conflicto.desenlace = des; e.conflicto.resueltoEn = faseAbs(e);
  nota(e, tx);
  convocar(e);
}

/** Resolver el conflicto (de cualquier forma) hace que el alcalde te convoque y abre el Edificio de Justicia. */
function convocar(e: Estado) {
  e.flags.justicia_abierta = true;
  nota(e, 'Un agente te busca: el alcalde quiere verte en el Edificio de Justicia.');
}

function mejoraEnfermo(e: Estado, out: Aviso[]) {
  const p = P(e);
  if (e.flags.enfermo_curado) return;
  e.flags.enfermo_curado = 'tarde';
  npc(e, p.enfermo).rutina = ['veta_6', 'clinica_camilla', 'veta_6', 'veta_6'];
  const tx = `Han llegado las medicinas por la vía oficial. ${nom(e, p.enfermo)} mejora, aunque sigue débil.`;
  nota(e, tx); out.push({ texto: tx, tipo: 'historia' });
}

// ---------------------------------------------------------------- recados
export function tituloRecado(e: Estado, r: Recado) {
  if (r.id === 'almuerzo') return `Llevar el almuerzo (un pan) a ${nom(e, r.para!)}, en la Estación de Carbón`;
  if (r.id === 'hierbas') return 'Recoger 3 manojos de hierbas en la Pradera para la enfermera';
  if (r.id === 'paquete') return `Entregar un paquete ${enDistrito(e) ? 'de la tienda' : 'del Hob'} a ${nom(e, r.para!)}`;
  return 'Poner una trampa en la Pradera y llevarle el conejo a tu hermano';
}
export const plazoTexto = (t: number) => `día ${Math.floor(t / 4)}, ${FASES[t % 4]}`;

// ---------------------------------------------------------------- hablar
/** Bocadillo sobre la cabeza (fila 4 de la lámina): «!» si tiene algo para ti, pan si espera pan. */
export function iconoNpc(e: Estado, id: string): 'alerta' | 'pan' | null {
  if (e.capitulo === 'regreso') return null;
  for (const r of e.recados) {
    if (r.estado === 'aceptado' && r.id === 'almuerzo' && r.para === id) return 'pan';
    if (r.estado === 'aceptado' && ((r.para === id && r.id === 'paquete') || (r.de === id && (r.id === 'hierbas' || r.id === 'trampa')))) return 'alerta';
    if (r.estado === 'pendiente' && r.de === id) return 'alerta';
  }
  const c = e.conflicto;
  if (!c.desenlace && Object.values(c.participantes).includes(id) && !c.pasos[`hablado_${id}`]) return 'alerta';
  return null;
}

/** Qué dice un NPC ahora (según rol, conflicto, vínculo, fase y desenlaces). */
export function hablar(e: Estado, id: string): Dialogo {
  const n = npc(e, id), c = e.conflicto, p = c.participantes;
  const v = e.vinculos[id] ?? 0;
  const yo = (texto: string): Linea => ({ quien: id, texto });

  if (e.capitulo === 'regreso') return hablarRegreso(e, n);

  // recados que se entregan a este NPC
  for (const r of e.recados) {
    if (r.estado !== 'aceptado') continue;
    if (r.id === 'almuerzo' && r.para === id) return d('C', [yo('¿Pan? ¿De parte de tu madre? Dile que gracias.')], [{ texto: 'Entregar el pan', accion: `recado_entregar:${r.id}`, bloqueada: tiene(e, 'pan') ? undefined : 'Necesitas un pan' }, { texto: 'Luego', accion: 'nada' }]);
    if (r.id === 'paquete' && r.para === id) return d('C', [yo('¿Eso es lo que mandan del Hob? Rápido, que no lo vea el agente.')], [{ texto: 'Entregar el paquete', accion: `recado_entregar:${r.id}` }]);
    if (r.id === 'hierbas' && r.de === id) return d('C', [yo('¿Traes las hierbas? Necesito tres manojos.')], [{ texto: 'Dar 3 manojos', accion: `recado_entregar:${r.id}`, bloqueada: tiene(e, 'hierbas', 3) ? undefined : `Llevas ${e.inventario.hierbas ?? 0}` }, { texto: 'Aún no', accion: 'nada' }]);
    if (r.id === 'trampa' && r.de === id) return d('C', [yo('¿Ha caído algo en la trampa?')], [{ texto: 'Dar el conejo', accion: `recado_entregar:${r.id}`, bloqueada: tiene(e, 'conejo') ? undefined : 'No llevas conejo' }, { texto: 'Todavía no', accion: 'nada' }]);
  }
  // recados que ofrece
  const ofrece = e.recados.find((r) => r.de === id && r.estado === 'pendiente');
  if (enDistrito(e)) return hablarD(e, id, ofrece);

  // ---- participantes del conflicto
  if (!c.desenlace) {
    const dc = hablarConflicto(e, n);
    if (dc) return dc;
  } else {
    const dc = hablarSecuela(e, n);
    if (dc) return dc;
  }

  switch (n.rol) {
    case 'madre': {
      const l = [yo(e.fase === 3 ? 'Es tarde. Duerme algo: mañana será largo.' : `Cariño, ${c.desenlace ? 'todo el barrio habla de lo que hiciste.' : 'ten cuidado ahí fuera, hoy está todo revuelto.'}`)];
      const op: Opcion[] = [];
      if (ofrece) { l.push(yo(textoOferta(e, ofrece))); op.push({ texto: 'Lo hago', accion: `recado_aceptar:${ofrece.id}` }, { texto: 'Ahora no', accion: 'nada' }); }
      return d('C', l, op.length ? op : undefined);
    }
    case 'hermano': {
      const l = [yo(e.flags.cosecha_avisada ? 'Mañana es la Cosecha... ¿Tú tienes miedo?' : 'He visto conejos junto a la alambrada. Si tuviéramos una trampa...')];
      if (ofrece) return d('C', [...l, yo(textoOferta(e, ofrece))], [{ texto: 'Trato hecho', accion: `recado_aceptar:${ofrece.id}` }, { texto: 'Otro día', accion: 'nada' }]);
      return d('C', l);
    }
    case 'panadero': {
      const desc = e.flags.descuento_pan ? ' Para ti, a mitad de precio.' : '';
      return { ...d('C', [yo(`Pan de carbón, de nuez y galletas.${desc}`)], [{ texto: 'Comprar', accion: 'tienda:panaderia' }, { texto: 'Nada', accion: 'nada' }]), tienda: undefined };
    }
    case 'enfermera': {
      const l = [yo(e.necesidades.salud < 100 ? 'Te veo mala cara. Puedo curarte (2 monedas).' : 'Vendas y ungüentos. Y si traes hierbas de la Pradera, te las compro.')];
      const op: Opcion[] = [{ texto: 'Comprar / vender', accion: 'tienda:clinica' }, { texto: 'Curarme (2)', accion: 'curar', bloqueada: e.monedas >= 2 ? undefined : 'Sin monedas' }];
      if (ofrece) { l.push(yo(textoOferta(e, ofrece))); op.push({ texto: 'Acepto el recado', accion: `recado_aceptar:${ofrece.id}` }); }
      op.push({ texto: 'Adiós', accion: 'nada' });
      return d('C', l, op);
    }
    case 'comerciante': {
      const l = [yo(e.flags.hob_precintado ? 'Los agentes han precintado medio Hob. Lo que queda, rápido.' : 'Aquí se compra y se vende de todo. Y no se pregunta.')];
      const op: Opcion[] = [{ texto: 'Comprar / vender', accion: 'tienda:hob' }];
      if (ofrece) { l.push(yo(textoOferta(e, ofrece))); op.push({ texto: 'Acepto', accion: `recado_aceptar:${ofrece.id}` }); }
      op.push({ texto: 'Adiós', accion: 'nada' });
      return d('C', l, op);
    }
    case 'mentor':
      return d('C', [yo(e.flags.cosecha_avisada ? 'Si te toca, busca agua antes que pelea. Eso es todo lo que sé.' : 'Gané hace años. No me preguntes cómo. Déjame beber.')]);
    case 'agente':
      if (e.flags.justicia_abierta && !e.flags.alcalde_visto) return d('C', [yo('El alcalde te espera dentro. Ahora.')]);
      return d('C', [yo(e.flags.cosecha_avisada ? 'Mañana, todos a la plaza. Sin excusas.' : 'Circula. El Edificio de Justicia está cerrado mientras preparan la Cosecha.')]);
    case 'capataz':
      return d('C', [yo('¿Quieres un turno? Pago tres monedas por carretilla bien cargada.')], [{ texto: 'Trabajar un turno', accion: 'trabajar', bloqueada: e.necesidades.energia >= 15 ? undefined : 'Estás agotad' + (e.jugador.look.base === 'melena' ? 'a' : 'o') }, { texto: 'No', accion: 'nada' }]);
    case 'alcalde':
      return hablarAlcalde(e);
    default: {
      const frases = [
        'Dicen que este año habrá más papeletas que nunca.',
        'Mi abuelo decía que el carbón también se cansa.',
        'Si vas a la Pradera, no toques la alambrada. A veces tiene corriente.',
        'El pan de nuez de la panadería es lo único bueno de la semana.',
        'En el Hob venden cuerdas buenas. Por si acaso.',
        `¿Has oído lo de ${c.familia === 'derrumbe' ? 'la galería tres' : c.familia === 'medicinas' ? 'las medicinas' : 'el fiado del panadero'}?`,
      ];
      const r = new Rng(`${e.semilla}:${id}:${e.dia}:${e.fase}`);
      const l = [yo(r.pick(frases))];
      if (ofrece) return d('C', [...l, yo(textoOferta(e, ofrece))], [{ texto: 'Vale', accion: `recado_aceptar:${ofrece.id}` }, { texto: 'No', accion: 'nada' }]);
      if (v >= 2) l.push(yo('Gracias otra vez. No lo olvidamos.'));
      if (v <= -2) return d('C', [yo('No tengo nada que hablar contigo.')]);
      return d('C', l);
    }
  }
}

function textoOferta(e: Estado, r: Recado) {
  const pl = plazoTexto(r.limite);
  if (r.id === 'almuerzo') return `¿Le llevas este almuerzo a ${nom(e, r.para!)} a la Estación? Antes del ${pl}. (Te doy un pan.)`;
  if (r.id === 'hierbas') return `Necesito tres manojos de hierbas de la Pradera antes del ${pl}. Te pago ${r.recompensa}.`;
  if (r.id === 'paquete') return `Lleva esto a ${nom(e, r.para!)} antes del ${pl}. Sin abrirlo. ${r.recompensa} monedas.`;
  return `Si pones una trampa en la Pradera y me traes un conejo antes del ${pl}, lo vendemos a medias.`;
}

function hablarConflicto(e: Estado, n: Npc): Dialogo | null {
  const c = e.conflicto, p = c.participantes, id = n.id;
  const yo = (texto: string): Linea => ({ quien: id, texto });
  if (c.familia === 'derrumbe') {
    if (id === p.pariente) {
      if (c.pasos.compromiso) return d('C', [yo(`¿Tienes pico y lámpara? La entrada a la galería está en la bocamina. Por favor, date prisa.`)]);
      return d('A', [yo(`¡Ayuda! ${nom(e, p.victima)} sigue ahí abajo, en la galería tres. ${CAUSAS.derrumbe[c.causa]}`), yo('El capataz quiere tapiarla hoy mismo. Si la sellan, se acabó.')],
        [{ texto: 'Le sacaré de ahí', accion: 'derrumbe_compromiso' }, { texto: 'No puedo hacer nada', accion: 'nada' }]);
    }
    if (id === p.capataz) {
      const oferta = (e.flags.oferta_capataz as number) ?? 6;
      return d('A', [yo('La galería tres está perdida. Si no la sellamos, se viene abajo el pozo entero y perdemos la cuota del mes.'), yo(`Necesito un testigo que firme que no había nadie con vida. Te pago ${oferta} monedas.`)],
        [{ texto: `Firmar (sellar la galería, +${oferta})`, accion: 'derrumbe_sellar' }, { texto: 'Quiero intentar sacarle', accion: 'derrumbe_permiso' }, { texto: 'Me lo pienso', accion: 'nada' }]);
    }
  }
  if (c.familia === 'medicinas') {
    if (id === p.enfermera) {
      const via = c.causa === 1 ? 'El frasco que falta lo tienen en el Hob.' : 'Dicen que en el Hob han aparecido frascos del envío.';
      return d('A', [yo(`${nom(e, p.enfermo)} no aguantará muchos días sin medicina. ${CAUSAS.medicinas[c.causa]}`), yo(`${via} O se puede presentar una solicitud al agente de la plaza: tarda, pero es legal.`)],
        [{ texto: 'Dar la medicina', accion: 'medicinas_entregar', bloqueada: tiene(e, 'medicina') ? undefined : 'No llevas medicina' }, ...(tiene(e, 'hierbas') ? [{ texto: 'Dar hierbas para una tisana', accion: 'medicinas_tisana' }] : []), { texto: 'Veré qué puedo hacer', accion: 'nada' }]);
    }
    if (id === p.tutor) return d('C', [yo(`Llevo dos noches sin dormir. Si sabes de alguien que tenga medicina... pagaría lo que fuera, pero no tengo nada.`)]);
    if (id === p.enfermo) return d('C', [yo('...tengo frío...')]);
    if (n.rol === 'agente') return d('C', [yo('¿Una solicitud de medicinas? Son 3 monedas de tasa. Llegarán cuando lleguen.')],
      [{ texto: 'Presentar la solicitud (3)', accion: 'medicinas_solicitud', bloqueada: e.monedas >= 3 ? undefined : 'Faltan monedas' }, { texto: 'No', accion: 'nada' }]);
  }
  if (c.familia === 'pan') {
    if (id === p.panadero) return d('A', [yo(`${nom(e, p.deudor)} me debe cinco monedas de pan. ${CAUSAS.pan[c.causa].replace(/^./, (m) => m.toUpperCase())}.`), yo('Si hoy no paga, le corto el fiado y que se lo explique al agente. ¿Me acompañas a cobrarle? Te lo pagaré bien.')],
      [{ texto: 'Pagar su deuda (5)', accion: 'pan_pagar', bloqueada: e.monedas >= 5 ? undefined : 'Faltan monedas' }, { texto: 'Trabajar en el horno para saldarla', accion: 'pan_trabajar' }, { texto: 'Acompañarle a cobrar', accion: 'pan_cobrar' }, { texto: 'Comprar pan', accion: 'tienda:panaderia' }]);
    if (id === p.deudor) return d('C', [yo('No es vergüenza deber pan. Es vergüenza no poder darlo. Si me cortan el fiado, mis hijos tendrán que pedir teselas.')]);
    if (id === p.hijo) return d('C', [yo('Mi familia no es de ladrones. Solo necesitamos un par de semanas.')]);
  }
  return null;
}

function hablarSecuela(e: Estado, n: Npc): Dialogo | null {
  const c = e.conflicto, p = c.participantes, id = n.id, des = c.desenlace!;
  const yo = (texto: string): Linea => ({ quien: id, texto });
  if (c.familia === 'derrumbe') {
    if (id === p.victima) return d('C', [yo('Sigo oyendo crujir la roca cuando cierro los ojos. Te debo la vida.')]);
    if (id === p.pariente) return d('C', [yo(des === 'A' ? 'Ten esto: era de la familia. Que te dé suerte si te toca.' : des === 'B' ? 'Firmaste. Por unas monedas. No me hables.' : 'Llegaste tarde. Todos llegamos tarde.')]);
    if (id === p.capataz) return d('C', [yo(des === 'A' ? 'Me has costado una multa y un día de cuota. Pero bueno... vivo, ¿eh?' : 'Buen trabajo. Aquí no ha pasado nada.')]);
  }
  if (c.familia === 'medicinas') {
    if (id === p.enfermo && npc(e, id).presente) return d('C', [yo(e.flags.enfermo_curado === 'pronto' ? '¡Ya puedo correr otra vez!' : 'Aún me canso, pero estoy mejor.')]);
    if (id === p.tutor) return d('C', [yo(des === 'A' ? 'Nunca sabré cómo pagarte. Cuenta con nosotros.' : des === 'B' ? 'Hiciste lo correcto, dicen. Yo solo sé que esperar casi le cuesta la vida.' : 'Se lo llevaron. Nadie nos dice adónde.')]);
  }
  if (c.familia === 'pan') {
    if (id === p.hijo) return d('C', [yo(des === 'A' ? 'Gracias. De verdad. Si algún día puedo devolvértelo, lo haré.' : 'Ahora tenemos que pedir teselas. Más papeletas en la urna. Gracias por nada.')]);
    if (id === p.deudor) return d('C', [yo(des === 'A' ? 'Has hecho por mi familia más que nadie en este distrito.' : 'Ya tienes lo que querías. El reloj de mi padre.')]);
  }
  return null;
}

function hablarAlcalde(e: Estado): Dialogo {
  const c = e.conflicto;
  const yo = (texto: string): Linea => ({ quien: porRol(e, 'alcalde').id, texto });
  if (e.flags.cosecha_avisada) return d('C', [yo('La Cosecha es mañana al amanecer. Vete a casa.')], [{ texto: 'Estoy listo/a: que sea ya', accion: 'cosecha_ya' }, { texto: 'Me voy', accion: 'nada' }]);
  const juicio: Record<Desenlace, string> = {
    A: c.familia === 'derrumbe' ? 'Has desobedecido a un capataz y te has jugado el cuello en una galería sellada. La gente habla de ti.' : c.familia === 'medicinas' ? 'Sé de dónde salió ese frasco. No lo pondré por escrito. Esta vez.' : 'Pagar deudas ajenas. Generoso... o insensato. Ya veremos.',
    B: c.familia === 'derrumbe' ? 'Has firmado lo que había que firmar. El distrito necesita gente que entienda cómo funcionan las cosas.' : c.familia === 'medicinas' ? 'Una solicitud en regla. Así se hacen las cosas. Lo tendré en cuenta.' : 'Has ayudado a que se cumplan los compromisos. Bien.',
    fallo: 'Lo que pasó no tiene arreglo. Al menos no estorbaste.',
  };
  return d('A', [yo(juicio[c.desenlace ?? 'fallo']), yo('Te he hecho llamar por otra cosa. La Cosecha es mañana al amanecer. Quiero a todo el mundo en la plaza, limpio y en fila.'), yo('Si tienes algo que preparar, hazlo hoy.')],
    [{ texto: 'Entendido', accion: 'alcalde_visto' }]);
}

function hablarRegreso(e: Estado, n: Npc): Dialogo {
  const yo = (texto: string): Linea => ({ quien: n.id, texto });
  const ob = e.obstaculo!;
  if (n.rol === 'agente' && ob.tipo === 'guardia' && !ob.resuelto)
    return d('A', [yo(`Nadie cruza la verja hacia ${regresoTexto(e)} sin pagar el peaje. Ni siquiera quien vuelve de la arena.`)],
      [{ texto: 'Pagar 6 monedas', accion: 'obstaculo_pagar', bloqueada: e.monedas >= 6 ? undefined : 'Faltan monedas' }, ...(tiene(e, 'reloj') ? [{ texto: 'Darle el reloj', accion: 'obstaculo_reloj' }] : []), { texto: `Convencerle (carisma ${e.stats.carisma})`, accion: 'obstaculo_carisma' }, { texto: 'Ahora no', accion: 'nada' }]);
  if (n.rol === 'alcalde' && ob.tipo === 'salvoconducto' && !ob.resuelto)
    return d('A', [yo(`¿Un salvoconducto para ${regresoTexto(e)}? Vencedor o no, eso requiere que alguien responda por ti.`)],
      [{ texto: 'Que respondan los vecinos', accion: 'obstaculo_vecinos', bloqueada: e.reputacion.vecinos >= 1 ? undefined : 'Los vecinos no te avalan' }, { texto: 'Pagar la tasa (5)', accion: 'obstaculo_tasa', bloqueada: e.monedas >= 5 ? undefined : 'Faltan monedas' }, ...(e.reputacion.autoridad >= 1 ? [{ texto: 'Recordarle tu firma', accion: 'obstaculo_autoridad' }] : []), { texto: 'Luego', accion: 'nada' }]);
  if (n.rol === 'capataz' && ob.tipo === 'aguja' && !ob.resuelto)
    return d('A', [yo(`La aguja de la vía hacia ${regresoTexto(e)} está agarrotada desde el invierno. La llave la tengo yo.`)],
      [{ texto: 'Pedirle la llave', accion: 'obstaculo_llave', bloqueada: (e.vinculos[n.id] ?? 0) >= 0 || e.reputacion.autoridad >= 1 ? undefined : 'No se fía de ti' }, { texto: 'Trabajar un turno a cambio', accion: 'obstaculo_turno' }, { texto: 'Luego', accion: 'nada' }]);
  const r = new Rng(`${e.semilla}:${n.id}:vuelta`);
  return d('C', [yo(r.pick([`¡Has vuelto! Todo el ${e.distrito ?? 12} lo vio en la pantalla de la plaza.`, 'No sé qué decirte. Me alegro de verte con vida.', `Dicen que vas hacia ${regresoTexto(e)}. Ten cuidado en el camino.`]))]);
}

// ---------------------------------------------------------------- acciones
export interface Resultado { dialogo?: Dialogo; avisos: Aviso[]; tienda?: string; minijuego?: Dialogo['minijuego']; escena?: Dialogo['escena']; }

export function elegir(e: Estado, accion: string): Resultado {
  const c = e.conflicto, p = c.participantes, out: Resultado = { avisos: [] };
  const [a, arg] = accion.split(':');
  if (a.startsWith('d_')) return elegirD(e, accion, out);
  const say = (quien: string, texto: string, estilo: 'C' | 'A' = 'C') => { out.dialogo = d(estilo, [{ quien, texto }]); };
  switch (a) {
    case 'nada': break;
    case 'dormir': out.avisos.push(...dormir(e, true)); break;
    case 'descansar': out.avisos.push(...dormir(e, false)); break;
    case 'tienda': out.tienda = arg; break;
    case 'curar': e.monedas -= 2; e.necesidades.salud = 100; say((e.npcs.find((n) => n.rol === 'enfermera') ?? porRol(e, 'veterinario')).id, 'Listo. Y no vuelvas a meterte donde no debes.'); break;
    case 'trabajar': out.minijuego = 'carbon'; break;
    case 'recado_aceptar': {
      const r = e.recados.find((x) => x.id === arg)!;
      r.estado = 'aceptado';
      if (r.id === 'almuerzo') dar(e, 'pan');
      nota(e, `Recado aceptado: ${tituloRecado(e, r)} (antes del ${plazoTexto(r.limite)}).`);
      out.avisos.push({ texto: 'Recado anotado en el diario', tipo: 'recado' });
      break;
    }
    case 'recado_entregar': {
      const r = e.recados.find((x) => x.id === arg)!;
      if (r.id === 'almuerzo') dar(e, 'pan', -1);
      if (r.id === 'hierbas') dar(e, 'hierbas', -3);
      if (r.id === 'trampa') dar(e, 'conejo', -1);
      r.estado = 'hecho'; e.monedas += r.recompensa;
      vinc(e, r.de, 1); if (r.para) vinc(e, r.para, 1);
      if (r.id === 'paquete') rep(e, 'hob', 1);
      if (r.id === 'almuerzo' || r.id === 'hierbas') rep(e, 'vecinos', 1);
      if (r.id === 'hierbas' && c.familia === 'medicinas' && !c.desenlace) { c.limite += 1; nota(e, 'Con las hierbas, la enfermera gana tiempo para el enfermo.'); }
      nota(e, `Recado cumplido: ${tituloRecado(e, r)}. +${r.recompensa} monedas.`);
      say(r.para ?? r.de, 'Gracias. Toma, lo prometido.');
      break;
    }
    // ---- derrumbe
    case 'derrumbe_compromiso': c.pasos.compromiso = true; vinc(e, p.pariente, 1); nota(e, `Prometiste a ${nom(e, p.pariente)} sacar a ${nom(e, p.victima)} de la galería tres. Hacen falta pico y lámpara.`); break;
    case 'derrumbe_permiso': c.pasos.compromiso = true; c.pasos.permiso = true; say(p.capataz, 'Si entras, es cosa tuya. Necesitarás pico y lámpara. Y date prisa: esta tarde la tapio.', 'A'); break;
    case 'derrumbe_sellar': {
      const oferta = (e.flags.oferta_capataz as number) ?? 6;
      e.monedas += oferta; rep(e, 'autoridad', 2); rep(e, 'vecinos', -2);
      vinc(e, p.pariente, -3); vinc(e, p.capataz, 2);
      e.flags.galeria_sellada = true; e.flags.crespon = p.victima;
      npc(e, p.pariente).papeletas += 3;
      resolver(e, 'B', `Firmaste el acta. La galería tres queda sellada con ${nom(e, p.victima)} dentro. Te pagaron ${oferta} monedas. En su casa cuelga un crespón negro.`);
      say(p.capataz, 'Bien. Aquí no ha pasado nada.', 'A');
      break;
    }
    case 'escombro': {
      // un montón despejado (tras el minijuego)
      const k = Number(arg);
      c.pasos[`escombro_${k}`] = true;
      e.necesidades.energia = Math.max(0, e.necesidades.energia - 8);
      break;
    }
    case 'derrumbe_rescatar': {
      e.flags.victima_rescatada = true;
      npc(e, p.victima).presente = true;
      npc(e, p.victima).rutina = [`casa:${p.victima}`, `casa:${p.victima}`, 'plaza_6', `casa:${p.victima}`];
      vinc(e, p.pariente, 3); vinc(e, p.victima, 3); vinc(e, p.capataz, -2);
      rep(e, 'vecinos', 2); rep(e, 'autoridad', -1);
      const multa = Math.min(3, e.monedas); e.monedas -= multa;
      dar(e, 'cuerda'); e.flags.regalo_familia = 'cuerda';
      avanzar(e, 1).forEach((x) => out.avisos.push(x));
      resolver(e, 'A', `Sacaste a ${nom(e, p.victima)} de la galería tres. El capataz te multó con ${multa} monedas. ${nom(e, p.pariente)} te regaló una cuerda de la familia.`);
      out.dialogo = d('A', [{ quien: p.victima, texto: '¿Luz...? ¡Luz! Creía que ya no vendría nadie.' }, { quien: p.victima, texto: 'Vámonos de aquí antes de que caiga lo que queda.' }]);
      break;
    }
    // ---- medicinas
    case 'medicinas_entregar': {
      dar(e, 'medicina', -1);
      e.flags.enfermo_curado = 'pronto';
      npc(e, p.enfermo).rutina = ['veta_6', 'plaza_6', 'pradera_2', 'veta_6'];
      vinc(e, p.tutor, 3); vinc(e, p.enfermo, 3); vinc(e, p.enfermera, 1);
      rep(e, 'hob', 1); rep(e, 'autoridad', -1); rep(e, 'vecinos', 1);
      e.flags.redada_hob = faseAbs(e) + 2;
      resolver(e, 'A', `Llevaste a la clínica la medicina del Hob. ${nom(e, p.enfermo)} se recupera. Los agentes empiezan a hacer preguntas sobre el Hob.`);
      say(p.enfermera, 'No quiero saber de dónde ha salido. Gracias.', 'A');
      break;
    }
    case 'medicinas_tisana': dar(e, 'hierbas', -1); c.limite += 1; vinc(e, p.enfermera, 1); say(p.enfermera, 'Una tisana le bajará la fiebre un rato. Ganamos algo de tiempo.'); break;
    case 'medicinas_solicitud': {
      e.monedas -= 3; rep(e, 'autoridad', 2); vinc(e, p.tutor, -1); vinc(e, p.enfermera, 1);
      e.flags.medicinas_llegan = e.dia + 2; e.flags.recomendacion = true;
      resolver(e, 'B', `Presentaste una solicitud oficial de medicinas. Llegarán en dos días. El alcalde lo tendrá en cuenta.`);
      say(porRol(e, 'agente').id, 'Sellada. El alcalde verá tu nombre en la lista de los que cumplen.', 'A');
      break;
    }
    // ---- pan
    case 'pan_pagar': {
      e.monedas -= 5; vinc(e, p.deudor, 2); vinc(e, p.hijo, 3); rep(e, 'vecinos', 1);
      npc(e, p.hijo).papeletas = Math.max(1, npc(e, p.hijo).papeletas - 1);
      resolver(e, 'A', `Pagaste la deuda de pan de ${nom(e, p.deudor)}. Su familia conserva el fiado.`);
      say(p.panadero, 'Cuentas saldadas. No sé si eres buena persona o tonta. Toma, invita la casa.', 'A'); dar(e, 'pan');
      break;
    }
    case 'pan_trabajar': out.minijuego = 'horno'; break;
    case 'horno_hecho': {
      e.flags.turnos_horno = ((e.flags.turnos_horno as number) || 0) + 1;
      e.monedas += 0;
      avanzar(e, 1).forEach((x) => out.avisos.push(x));
      if (c.desenlace) break;
      if ((e.flags.turnos_horno as number) >= 2) {
        vinc(e, p.deudor, 2); vinc(e, p.hijo, 3); vinc(e, p.panadero, 1); rep(e, 'vecinos', 1);
        npc(e, p.hijo).papeletas = Math.max(1, npc(e, p.hijo).papeletas - 1);
        resolver(e, 'A', `Trabajaste dos turnos en el horno para saldar la deuda de ${nom(e, p.deudor)}. Conservan el fiado.`);
        say(p.panadero, 'Dos hornadas. Deuda saldada. Tienes buena mano con la masa.', 'A');
      } else say(p.panadero, 'Una hornada. Falta otra para saldarlo.');
      break;
    }
    case 'pan_cobrar': {
      vinc(e, p.panadero, 3); vinc(e, p.hijo, -3); vinc(e, p.deudor, -3); rep(e, 'autoridad', 1); rep(e, 'vecinos', -1);
      dar(e, 'reloj'); dar(e, 'pan_nuez', 2); e.flags.descuento_pan = true; e.flags.sin_fiado = p.deudor;
      npc(e, p.hijo).papeletas += 4;
      avanzar(e, 1).forEach((x) => out.avisos.push(x));
      resolver(e, 'B', `Acompañaste al panadero a cobrar. ${nom(e, p.deudor)} pagó con un reloj de bolsillo, que acabó en tus manos. Su familia pierde el fiado y pedirá teselas.`);
      out.dialogo = d('A', [{ quien: p.deudor, texto: 'Llevaos el reloj. Era de mi padre. Ya no nos queda nada que fiar.' }, { quien: p.panadero, texto: 'Quédatelo tú: tu parte. Y desde hoy, el pan te sale a mitad de precio.' }]);
      break;
    }
    // ---- alcalde y Cosecha
    case 'alcalde_visto': e.flags.alcalde_visto = true; e.flags.cosecha_avisada = e.dia; nota(e, 'El alcalde avisa: la Cosecha es mañana al amanecer.'); break;
    case 'cosecha_ya': e.flags.cosecha_ya = true; out.escena = 'cosecha'; break;
    // ---- regreso: obstáculo hacia el 11
    case 'obstaculo_pagar': e.monedas -= 6; obstaculoHecho(e, 'Pagaste el peaje. El agente abre el candado de la verja.'); break;
    case 'obstaculo_reloj': dar(e, 'reloj', -1); obstaculoHecho(e, 'El agente se guardó el reloj y abrió la verja sin mirarte.'); break;
    case 'obstaculo_carisma': {
      const r = derive(e.semilla, `carisma:${e.dia}:${e.fase}`);
      if (r.int(1, 20) + (e.stats.carisma - 10) >= 12) obstaculoHecho(e, 'Le recordaste quién ha vuelto vivo de la arena. Abre la verja.');
      else { say(porRol(e, 'agente').id, 'Bonito discurso. El peaje sigue siendo el peaje.'); avanzar(e, 1).forEach((x) => out.avisos.push(x)); }
      break;
    }
    case 'obstaculo_vecinos': obstaculoHecho(e, 'Tres vecinos firman por ti. El alcalde sella el salvoconducto.'); dar(e, 'salvoconducto'); break;
    case 'obstaculo_tasa': e.monedas -= 5; obstaculoHecho(e, 'Pagaste la tasa. Salvoconducto sellado.'); dar(e, 'salvoconducto'); break;
    case 'obstaculo_autoridad': obstaculoHecho(e, 'El alcalde recuerda tu firma y sella el salvoconducto sin más preguntas.'); dar(e, 'salvoconducto'); break;
    case 'obstaculo_llave': dar(e, 'llave_aguja'); nota(e, 'El capataz te da la llave de la aguja. Hay que moverla junto a la estación.'); say(porRol(e, 'capataz').id, 'Tómala. La aguja está al final del andén.'); break;
    case 'obstaculo_turno':
      if (enDistrito(e)) { out.minijuego = 'trabajo'; (out as any).arg = `${Object.keys(defDe(e).trabajos)[0]}:llave`; break; }
      out.minijuego = 'carbon'; e.flags.turno_por_llave = true; break;
    case 'aguja': obstaculoHecho(e, `Moviste la aguja: la vía hacia ${regresoTexto(e)} queda libre.`); break;
  }
  return out;
}

function obstaculoHecho(e: Estado, tx: string) {
  e.obstaculo!.resuelto = true; e.flags.verja_abierta = true;
  nota(e, tx);
}

/** Resultado de un minijuego de trabajo. calidad 0..1 */
export function finTrabajo(e: Estado, tipo: 'carbon' | 'horno' | `trabajo:${string}`, calidad: number): Resultado {
  if (tipo.startsWith('trabajo:')) return finTrabajoD(e, tipo.slice(8), calidad, (n) => avanzar(e, n));
  const out: Resultado = { avisos: [] };
  if (tipo === 'carbon') {
    const pago = 1 + Math.round(calidad * 3);
    e.monedas += pago; e.necesidades.energia = Math.max(0, e.necesidades.energia - 20);
    e.stats.fuerza += calidad > 0.7 ? 1 : 0;
    avanzar(e, 1).forEach((x) => out.avisos.push(x));
    nota(e, `Turno en la Estación de Carbón: +${pago} monedas.`);
    if (e.flags.turno_por_llave) { delete e.flags.turno_por_llave; dar(e, 'llave_aguja'); nota(e, 'El capataz te da la llave de la aguja por el turno.'); }
    out.dialogo = d('C', [{ quien: porRol(e, 'capataz').id, texto: `${pago} monedas. ${calidad > 0.7 ? 'Buen trabajo.' : 'Se puede hacer mejor.'}` }]);
  } else {
    e.necesidades.energia = Math.max(0, e.necesidades.energia - 15);
    return elegir(e, 'horno_hecho');
  }
  return out;
}

/** Interacciones con objetos del mapa (se identifican por nombre). */
export function usar(e: Estado, uso: string): Resultado {
  const out: Resultado = { avisos: [] };
  const c = e.conflicto, p = c.participantes;
  const narr = (texto: string, estilo: 'C' | 'A' = 'A') => { out.dialogo = d(estilo, [{ quien: 'narrador', texto }]); };
  const [u, arg] = uso.split(':');
  if (enDistrito(e)) { const rd = usarD(e, uso); if (rd) return rd; }
  switch (u) {
    case 'cama': {
      if (!explorando(e) && e.capitulo !== 'regreso') { narr('No es momento de dormir.'); break; }
      out.dialogo = d('A', [{ quien: 'narrador', texto: `Tu cama. ${e.fase === 3 ? 'Es de noche.' : 'Aún es de día.'}` }], [{ texto: 'Dormir hasta mañana', accion: 'dormir' }, { texto: 'Descansar un rato', accion: 'descansar' }, { texto: 'Nada', accion: 'nada' }]);
      break;
    }
    case 'hierbas': {
      const k = `hierba_${arg}_${e.dia}`;
      if (e.flags[k]) { narr('Aquí ya no quedan hierbas buenas.', 'C'); break; }
      e.flags[k] = true; dar(e, 'hierbas'); narr(`Recoges un manojo de hierbas (${e.inventario.hierbas}).`, 'C');
      break;
    }
    case 'cartel_ruta':
      narr(arg === 'rio'
        ? 'Cartel oxidado: «RÍO SIN NOMBRE · PROHIBIDO PESCAR · Orden del Capitolio». Alguien ha rascado «sin nombre» y ha escrito «de los que se fueron».'
        : 'Cartel caído: «RUTA 12 · ZONA RESTRINGIDA · Distrito 11 a 40 km». Debajo, a navaja: «no te pares en el puente».');
      break;
    case 'puesto_control':
      narr('La barrera está bajada y el candado es nuevo. Desde la caseta llega una radio y huele a café de verdad. Por aquí no se pasa sin un pase del Capitolio… todavía.');
      break;
    case 'ruinas':
      narr('Muros de hormigón comidos por el musgo. Entre los escombros, una placa con letras de antes de Panem que ya nadie sabe leer del todo: «…ESCUELA…».', 'C');
      break;
    case 'trampa': {
      const puesta = e.flags.trampa_puesta as number | undefined;
      if (puesta !== undefined) {
        if (faseAbs(e) - puesta >= 2) { delete e.flags.trampa_puesta; dar(e, 'conejo'); narr('¡Ha caído un conejo en la trampa!', 'C'); }
        else narr('La trampa sigue vacía. Vuelve más tarde.', 'C');
      } else if (tiene(e, 'trampa')) { dar(e, 'trampa', -1); e.flags.trampa_puesta = faseAbs(e); narr('Pones la trampa de lazo entre la hierba alta.', 'C'); }
      else narr('Un buen sitio para una trampa de lazo, si tuvieras una.', 'C');
      break;
    }
    case 'galeria': {
      if (c.familia !== 'derrumbe') { narr('Las galerías están cerradas a quien no tenga turno.'); break; }
      if (c.desenlace) { narr(e.flags.galeria_sellada ? 'La galería tres está tapiada con tablones y un sello del Capitolio.' : 'Han apuntalado la galería tres. Huele a polvo y a hierro.'); break; }
      if (!c.pasos.compromiso) { narr('Hay un corrillo junto a la bocamina. Alguien llora.'); break; }
      if (!tiene(e, 'lampara')) { narr('Está negro como la pez. Sin lámpara no darías ni diez pasos.'); break; }
      out.escena = undefined; (out as any).viaje = 'galeria';
      break;
    }
    case 'escombro': {
      if (c.pasos[`escombro_${arg}`]) break;
      if (!tiene(e, 'pico')) { narr('Roca y vigas partidas. Con las manos no basta: hace falta un pico.'); break; }
      out.minijuego = 'escombros'; (out as any).arg = arg;
      break;
    }
    case 'victima': {
      const libres = [0, 1, 2].every((k) => c.pasos[`escombro_${k}`]);
      if (!libres) { narr('Oyes una voz detrás de las rocas: «¿Hay alguien?»'); break; }
      return elegir(e, 'derrumbe_rescatar');
    }
    case 'tablon': {
      const lineas = [
        'AVISO: La Cosecha se celebrará en esta plaza. Asistencia obligatoria de 12 a 18 años.',
        `Turnos de la Estación de Carbón: se paga por carretilla.`,
        c.familia === 'medicinas' ? 'Solicitudes de medicinas: ante el agente de la plaza. Tasa: 3 monedas.' : 'Se busca: lámparas de minero en buen estado.',
        e.flags.sin_fiado ? `Panadería: se retira el fiado a ${nom(e, e.flags.sin_fiado as string)}.` : 'Panadería: pan de nuez los días de mercado.',
      ];
      out.dialogo = d('A', lineas.map((t) => ({ quien: 'tablon', texto: t })));
      break;
    }
    case 'estacion': return elegir(e, 'trabajar');
    case 'aguja': {
      if (e.capitulo !== 'regreso' || e.obstaculo?.tipo !== 'aguja') { narr('La aguja de la vía. Está agarrotada.', 'C'); break; }
      if (!tiene(e, 'llave_aguja')) { narr('La aguja no se mueve sin su llave. La tiene el capataz.'); break; }
      return elegir(e, 'aguja');
    }
    case 'verja': {
      if (e.capitulo === 'regreso' && e.flags.verja_abierta) { out.escena = 'fin_capitulo'; break; }
      if (e.capitulo === 'regreso') {
        const ob = e.obstaculo!;
        narr(ob.tipo === 'guardia' ? 'Un agente vigila la verja. Pide peaje.' : ob.tipo === 'salvoconducto' ? `Un cartel: «Paso hacia ${regresoTexto(e)} solo con salvoconducto sellado».` : `La aguja de la vía hacia ${regresoTexto(e)} está atascada: el tren no puede pasar. La llave la tiene el capataz.`);
        break;
      }
      narr(`La verja hacia la vía de ${regresoTexto(e)}. Cerrada con candado.`);
      break;
    }
    case 'puerta_justicia': {
      if (!e.flags.justicia_abierta && e.capitulo === 'd12') { narr('Cerrado. Un cartel: «Preparativos de la Cosecha. Prohibido el paso».'); break; }
      (out as any).viaje = 'justicia';
      break;
    }
    case 'casa_cerrada': narr('La puerta está cerrada.', 'C'); break;
    case 'crespon': narr('Un crespón negro cuelga de la puerta.', 'C'); break;
    case 'sin_fiado': narr('Un papel clavado en la puerta: «Sin fiado».', 'C'); break;
    case 'oveja': narr('Beee.', 'C'); break;
    case 'urna': narr('Dos urnas de cristal llenas de papeletas dobladas. En una de ellas está tu nombre.', 'C'); break;
  }
  return out;
}

export function dormir(e: Estado, todaLaNoche: boolean): Aviso[] {
  const n = todaLaNoche ? 4 - e.fase : 1;
  e.necesidades.energia = Math.min(100, e.necesidades.energia + (todaLaNoche ? 80 : 25));
  return avanzar(e, n);
}

// ---------------------------------------------------------------- tiendas
export interface ArticuloTienda { id: ObjetoId; precio: number; stock: number; }
export function precioCompra(e: Estado, tienda: string, o: ObjetoId) {
  let pr = OBJETOS[o].precio;
  if (tienda === 'panaderia' && e.flags.descuento_pan) pr = Math.max(1, Math.round(pr / 2));
  if (tienda === 'hob' && e.flags.hob_precintado) pr += 1;
  if (tienda === 'hob' && e.reputacion.hob >= 2) pr = Math.max(1, pr - 1);
  return pr;
}
export function precioVenta(tienda: string, o: ObjetoId) {
  if (tienda === 'clinica') return o === 'hierbas' ? 1 : 0;
  if (tienda === 'hob') return Math.max(1, Math.floor(OBJETOS[o].precio * 0.6));
  return 0;
}
export function articulos(e: Estado, tienda: string): ArticuloTienda[] {
  return Object.entries(e.stock[tienda] ?? {}).map(([id, stock]) => ({ id: id as ObjetoId, stock: stock!, precio: precioCompra(e, tienda, id as ObjetoId) }));
}
export function comprar(e: Estado, tienda: string, o: ObjetoId): string | null {
  const st = e.stock[tienda]?.[o] ?? 0, pr = precioCompra(e, tienda, o);
  if (st <= 0) return 'No queda.';
  if (e.monedas < pr) return 'No tienes monedas suficientes.';
  e.monedas -= pr; e.stock[tienda][o] = st - 1; dar(e, o);
  return null;
}
export function vender(e: Estado, tienda: string, o: ObjetoId): string | null {
  const pr = precioVenta(tienda, o);
  if (!pr) return 'Aquí no compran eso.';
  if (!tiene(e, o)) return 'No lo llevas.';
  dar(e, o, -1); e.monedas += pr; e.stock[tienda][o] = (e.stock[tienda][o] ?? 0) + 1;
  if (o === 'reloj' && tienda === 'hob') rep(e, 'hob', 1);
  return null;
}

/** Usar un objeto del inventario (comer, beber, curarse). */
export function consumir(e: Estado, o: ObjetoId): string | null {
  const def = OBJETOS[o];
  if (!tiene(e, o)) return 'No lo llevas.';
  if (!def.comida && !def.bebida && !def.cura && !def.energia) return 'No se puede usar así.';
  const n = e.necesidades;
  if (def.comida) n.hambre = Math.min(100, n.hambre + def.comida);
  if (def.bebida) n.sed = Math.min(100, n.sed + def.bebida);
  if (def.cura) n.salud = Math.min(100, n.salud + def.cura);
  if (def.energia) n.energia = Math.min(100, n.energia + def.energia);
  if (o === 'cantimplora') { e.flags.cantimplora_usos = ((e.flags.cantimplora_usos as number) ?? 3) - 1; if ((e.flags.cantimplora_usos as number) > 0) return null; }
  dar(e, o, -1);
  return null;
}

/** Visible en el mapa: lo que cambia según decisiones (para construir el 12). */
export function visible(e: Estado) {
  const p = e.conflicto.participantes;
  const casaDe = (id?: string) => (id ? npc(e, id).casa : -1);
  return {
    galeriaSellada: !!e.flags.galeria_sellada,
    galeriaApuntalada: e.conflicto.familia === 'derrumbe' && e.conflicto.desenlace === 'A',
    crespon: casaDe(e.flags.crespon as string | undefined),
    sinFiado: casaDe(e.flags.sin_fiado as string | undefined),
    hobPrecintado: !!e.flags.hob_precintado,
    justiciaAbierta: !!e.flags.justicia_abierta,
    verjaAbierta: !!e.flags.verja_abierta,
    tarima: e.capitulo === 'd12' || e.capitulo === 'cosecha',
    pantalla: e.capitulo === 'regreso',
    victimaFuera: !!e.flags.victima_rescatada,
    p,
  };
}

/** La redada al Hob llega dos fases después de sacar la medicina de allí. */
export function eventosProgramados(e: Estado): Aviso[] {
  const out: Aviso[] = [];
  if (e.flags.redada_hob && faseAbs(e) >= (e.flags.redada_hob as number) && !e.flags.hob_precintado) {
    e.flags.hob_precintado = true;
    e.stock.hob = Object.fromEntries(Object.entries(e.stock.hob).map(([k, v]) => [k, Math.max(0, (v ?? 0) - 1)]));
    const tx = 'Redada en el Hob: los agentes precintan medio mercado buscando medicinas robadas. Los precios suben.';
    nota(e, tx); out.push({ texto: tx, tipo: 'historia' });
  }
  return out;
}

export { PELO, PIEL, TELA };
