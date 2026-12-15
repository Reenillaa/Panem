// Edición: Cosecha (sorteo guardado), preparación con huecos limitados, entrevista,
// exhibición con patrocinadores y elección de objeto personal. Sin DOM.
import D12 from './d12.json';
import { derive, Rng } from '../core/rng';
import { DISTRITOS_RIVALES, DISTRITOS_EXTRA, NOMBRES, PATROCINADORES, OBJETOS_PERSONALES, ObjetoId, Stat } from './datos';
import { PELO, PIEL, TELA } from './aspecto';
import type { Estado, Tributo, Edicion } from './estado';
import { npc, nota, dar } from './historia';
import { DISTRITOS, nombreDistrito, siguienteDistrito } from './distritos';

// ---------------------------------------------------------------- Cosecha
export interface Sorteo { companero: string; pesos: { id: string; nombre: string; papeletas: number }[]; }

/** Sorteo con papeletas: las consecuencias (teselas, deudas, luto) cambian los pesos. Se guarda en el estado. */
export function sortear(e: Estado): Sorteo {
  const r = derive(e.semilla, e.distrito ? `cosecha:${e.distrito}` : 'cosecha');
  const pesos = e.npcs.filter((n) => n.joven && n.presente && n.rol !== 'hermano').map((n) => ({ id: n.id, nombre: n.nombre, papeletas: n.papeletas }));
  const companero = r.weighted(pesos.map((p) => ({ w: p.papeletas, v: p.id })));
  return { companero, pesos };
}

const CARACTERES: Tributo['caracter'][] = ['agresivo', 'cauto', 'astuto', 'amable'];

export function iniciarEdicion(e: Estado): Edicion {
  const s = sortear(e);
  const r = derive(e.semilla, e.distrito ? `rivales:${e.distrito}` : 'rivales');
  const usados = new Set(e.npcs.map((n) => n.nombre).concat(e.jugador.nombre));
  const rivales: Tributo[] = [];
  const comp = npc(e, s.companero);
  const vComp = e.vinculos[comp.id] ?? 0;
  const dist = e.distrito ?? 12;
  rivales.push({
    id: `t${dist}`, nombre: comp.nombre, distrito: dist, look: comp.look, npc: comp.id,
    stats: { fuerza: 9 + r.int(0, 3), agilidad: 9 + r.int(0, 3), ingenio: 9 + r.int(0, 3), carisma: 9 + r.int(0, 3) },
    caracter: vComp >= 2 ? 'amable' : vComp <= -2 ? 'agresivo' : r.pick(['cauto', 'astuto']),
    conocido: true, aliado: vComp >= 2,
  });
  const otros = dist === 12 ? DISTRITOS_RIVALES : [...DISTRITOS_RIVALES, ...DISTRITOS_EXTRA].filter((x) => x.n !== dist);
  for (const dd of r.sample(otros, 5)) {
    let nombre = ''; do nombre = r.pick(NOMBRES); while (usados.has(nombre)); usados.add(nombre);
    const base = r.pick(['a1', 'rubio', 'melena'] as const);
    const fuerte = dd.n <= 2 ? 3 : 0;
    rivales.push({
      id: `t${dd.n}`, nombre, distrito: dd.n,
      look: { base, aspecto: { pelo: r.pick(Object.values(PELO)), piel: r.pick(Object.values(PIEL)), chaqueta: TELA[dd.colores.chaqueta], bufanda: TELA[dd.colores.bufanda], pantalon: r.pick([TELA.marron, TELA.carbon, TELA.gris]), botas: TELA.marron, camisa: TELA.crema } },
      stats: { fuerza: 9 + fuerte + r.int(0, 4), agilidad: 9 + r.int(0, 4), ingenio: 9 + r.int(0, 4), carisma: 8 + r.int(0, 4) },
      caracter: dd.n <= 2 ? 'agresivo' : r.pick(CARACTERES), conocido: false, aliado: false,
    });
  }
  // en el Capitolio comen y duermen: se entra en la preparación descansado
  e.necesidades = { salud: 100, hambre: 90, sed: 90, energia: 100 };
  const ed: Edicion = { companero: s.companero, rivales, intentos: 0, dia: 1, huecos: 4, pruebas: [], hablados: [], patrocinadores: [], bajas: [], statsBase: { ...e.stats } };
  nota(e, `Cosecha: sale la papeleta de ${comp.nombre} (${pesos(s, comp.id)} papeletas en la urna). Y después, la tuya.`);
  return ed;
}
const pesos = (s: Sorteo, id: string) => s.pesos.find((p) => p.id === id)?.papeletas ?? 0;

// ---------------------------------------------------------------- preparación
export interface Prueba { id: string; nombre: string; texto: string; stat: Stat; segundos: number; }
export const PRUEBAS: Prueba[] = [
  { id: 'punteria', nombre: 'Puntería rápida', texto: 'Acierta a 10 dianas en 30 s.', stat: 'agilidad', segundos: 30 },
  { id: 'agilidad', nombre: 'Circuito de agilidad', texto: 'Completa el recorrido sin fallos.', stat: 'agilidad', segundos: 45 },
  { id: 'memoria', nombre: 'Memoria cívica', texto: 'Recuerda 5 emblemas en orden.', stat: 'ingenio', segundos: 20 },
  { id: 'combate', nombre: 'Combate con maniquí', texto: 'Golpea en el momento justo.', stat: 'fuerza', segundos: 25 },
  { id: 'oratoria', nombre: 'Ensayo ante el espejo', texto: 'Elige bien las palabras.', stat: 'carisma', segundos: 20 },
];

/** Registra una prueba (nota 0..1). Cada prueba gasta un hueco y sube la habilidad. */
export function hacerPrueba(e: Estado, id: string, nota01: number): string {
  const ed = e.edicion!, pr = PRUEBAS.find((p) => p.id === id)!;
  if (ed.huecos <= 0) return 'No te quedan huecos de entrenamiento.';
  ed.huecos--;
  const sube = nota01 >= 0.85 ? 3 : nota01 >= 0.5 ? 2 : nota01 >= 0.2 ? 1 : 0;
  e.stats[pr.stat] += sube;
  if (id === 'agilidad') e.stats.fuerza += sube >= 2 ? 1 : 0;
  ed.pruebas.push({ id, nota: Math.round(nota01 * 100) / 100 });
  nota(e, `Entrenamiento: ${pr.nombre} (${Math.round(nota01 * 100)}%). ${pr.stat} +${sube}.`);
  return `${pr.stat[0].toUpperCase()}${pr.stat.slice(1)} +${sube}`;
}

/** Hablar con un rival en el centro: lo conoces; con carisma o vínculo, alianza. */
export function hablarRival(e: Estado, id: string): { texto: string; alianza: boolean } {
  const ed = e.edicion!, t = ed.rivales.find((x) => x.id === id)!;
  t.conocido = true;
  if (!ed.hablados.includes(id)) ed.hablados.push(id);
  const r = derive(e.semilla, `rival:${id}:${ed.intentos}`);
  const frases: Record<Tributo['caracter'], string[]> = {
    agresivo: ['No pierdas el tiempo hablando conmigo. En la arena te buscaré primero.', 'Del 12, ¿eh? Carbón. Ya sabes lo que se hace con el carbón: se quema.'],
    cauto: ['Yo no me fío de nadie. Tú tampoco deberías.', 'Lo importante es el agua. Lo demás, después.'],
    astuto: ['Si me cuentas qué entrenas, te cuento qué entrena el del 2.', 'Las alianzas duran lo que dura la comida.'],
    amable: ['¿Tú también tienes miedo? Menos mal. Pensaba que era la única persona.', 'Si nos encontramos ahí dentro... podríamos no hacernos daño.'],
  };
  let alianza = false;
  if (t.npc) alianza = t.aliado;
  else if (t.caracter === 'amable' || (t.caracter === 'astuto' && e.stats.carisma >= 13)) alianza = r.int(1, 20) + (e.stats.carisma - 10) >= 10;
  if (alianza && !t.aliado) { t.aliado = true; nota(e, `Alianza con ${t.nombre} (Distrito ${t.distrito}).`); }
  const texto = t.npc
    ? (t.aliado ? 'Pase lo que pase ahí dentro, tú y yo no nos vamos a hacer daño. Lo juro por el 12.' : (e.vinculos[t.npc] ?? 0) <= -2 ? 'No creas que olvido lo que le hiciste a mi familia.' : 'Del mismo distrito no quiere decir del mismo lado. Ya veremos.')
    : r.pick(frases[t.caracter]) + (alianza ? ' ...Vale. Trato hecho.' : '');
  return { texto, alianza: t.aliado };
}

// ---------------------------------------------------------------- entrevista
export type Tono = 'humilde' | 'desafiante' | 'encantador' | 'astuto';
export interface Pregunta { texto: string; respuestas: { texto: string; tono: Tono; favor: number; requisito?: (e: Estado) => boolean }[]; }

export function preguntas(e: Estado): Pregunta[] {
  const c = e.conflicto;
  const extra = c.desenlace === 'A'
    ? { texto: c.familia === 'derrumbe' ? 'Saqué a una persona de una galería hundida. Esto no puede ser más oscuro.' : c.familia === 'medicinas' ? 'En mi distrito, una medicina vale más que una vida. Quiero cambiar eso.' : 'Pagué el pan de otra familia. En el 12 nos sostenemos así.', tono: 'humilde' as Tono, favor: 3 }
    : c.desenlace === 'B'
      ? { texto: 'Sé cumplir las normas cuando cuesta. Eso también es valor.', tono: 'astuto' as Tono, favor: 2 }
      : { texto: 'He visto cómo se pierde a alguien por llegar tarde. No volverá a pasarme.', tono: 'desafiante' as Tono, favor: 2 };
  return [
    {
      texto: 'La ciudadanía quiere saber: ¿por qué deberíamos recordar tu nombre?',
      respuestas: [
        { texto: 'Para servir a mi gente y traer oportunidades reales.', tono: 'humilde', favor: 1 },
        { texto: 'Porque voy a salir de esa arena por mi propio pie.', tono: 'desafiante', favor: 2 },
        { texto: '¿Mi nombre? Recordad mi sonrisa, que es más fácil.', tono: 'encantador', favor: e.stats.carisma >= 13 ? 3 : 1 },
      ],
    },
    {
      texto: 'Háblanos del Distrito 12. ¿Qué has dejado allí?',
      respuestas: [
        extra,
        { texto: 'A mi familia. Por ella hago esto.', tono: 'humilde', favor: 2 },
        { texto: 'Carbón y hollín. Nada que no pueda limpiarse.', tono: 'encantador', favor: 1 },
      ],
    },
    {
      texto: 'Última pregunta: ¿qué harás si te encuentras con tu compañero de distrito?',
      respuestas: [
        { texto: 'Le protegeré mientras pueda.', tono: 'humilde', favor: (e.vinculos[e.edicion!.companero] ?? 0) >= 1 ? 3 : 1 },
        { texto: 'Lo que haga falta. Aquí no hay distritos.', tono: 'desafiante', favor: 1 },
        { texto: 'Eso solo lo sabremos dentro. Y vosotros lo veréis.', tono: 'astuto', favor: e.stats.ingenio >= 13 ? 3 : 2 },
      ],
    },
  ];
}

export function responder(e: Estado, i: number, j: number) {
  const ed = e.edicion!;
  const q = preguntas(e)[i], a = q.respuestas[j];
  ed.entrevista ??= { respuestas: [], favor: 0, tono: {} };
  ed.entrevista.respuestas[i] = a.texto;
  ed.entrevista.favor += a.favor + (e.flags.recomendacion ? (i === 0 ? 1 : 0) : 0);
  ed.entrevista.tono[a.tono] = (ed.entrevista.tono[a.tono] ?? 0) + 1;
}

// ---------------------------------------------------------------- exhibición
/** Nota de la exhibición a partir de los aciertos del minijuego (0..1) y las habilidades. */
export function exhibir(e: Estado, aciertos01: number) {
  const ed = e.edicion!;
  const r = derive(e.semilla, `jurado:${ed.intentos}`);
  const base = 3 + aciertos01 * 5 + (e.stats.fuerza + e.stats.agilidad + e.stats.ingenio - 33) * 0.1;
  const jurado = [0, 1, 2].map(() => Math.max(1, Math.min(12, Math.round((base + (r.next() - 0.5) * 1.6) * 10) / 10)));
  const nota01 = Math.round((jurado.reduce((a, b) => a + b, 0) / 3) * 100) / 100;
  ed.exhibicion = { jurado, nota: nota01 };
  // patrocinadores: umbral de nota, más el tono de la entrevista que les gusta
  const tonos = ed.entrevista?.tono ?? {};
  ed.patrocinadores = PATROCINADORES.filter((p) => nota01 * 0.7 + (tonos[p.gusta] ?? 0) * 0.8 + (ed.entrevista?.favor ?? 0) * 0.1 + (e.flags.recomendacion && p.id === 'luz' ? 1.5 : 0) >= p.umbral).map((p) => p.id);
  nota(e, `Exhibición: ${nota01.toFixed(2)}. Patrocinan: ${ed.patrocinadores.map((id) => PATROCINADORES.find((p) => p.id === id)!.nombre).join(', ') || 'nadie'}.`);
  return ed.exhibicion;
}

export function objetosElegibles(e: Estado): ObjetoId[] {
  const l = [...OBJETOS_PERSONALES];
  if (e.flags.regalo_familia === 'cuerda' && !l.includes('cuerda')) l.push('cuerda');
  return l;
}
export function elegirObjeto(e: Estado, o: ObjetoId) { e.edicion!.objeto = o; nota(e, `Objeto personal: ${o}.`); }

/** Al perder en la arena: vuelta a la preparación con el sorteo intacto. */
export function reintentar(e: Estado) {
  const ed = e.edicion!;
  ed.intentos++; ed.huecos = 4;
  if (ed.statsBase) e.stats = { ...ed.statsBase }; ed.pruebas = []; ed.resultado = undefined; ed.bajas = [];
  ed.entrevista = undefined; ed.exhibicion = undefined; ed.patrocinadores = []; ed.objeto = undefined;
  e.necesidades = { salud: 100, hambre: 90, sed: 90, energia: 100 };
  e.capitulo = 'prep';
  nota(e, `Vuelves a la preparación (intento ${ed.intentos + 1}). El sorteo no cambia: ${npc(e, ed.companero).nombre} sigue siendo tu compañero/a.`);
}

export function tributoPorId(ed: Edicion, id: string) { return ed.rivales.find((t) => t.id === id); }
export { Rng, dar };

/** Tras ganar: vuelta al 12. El paso al 11 tiene un obstáculo elegido por la semilla. */
export function victoria(e: Estado) {
  const ed = e.edicion!;
  ed.resultado = 'victoria';
  e.capitulo = 'regreso';
  const dist = e.distrito ?? 12;
  const tipo = derive(e.semilla, dist === 12 ? 'obstaculo' : `obstaculo:${dist}`).pick(['salvoconducto', 'aguja', 'guardia'] as const);
  e.obstaculo = { tipo, resuelto: false };
  if (dist === 12) { e.jugador.mapa = 'd12'; e.jugador.x = D12.puntos.anden[0] as number; e.jugador.y = D12.puntos.anden[1] as number; e.jugador.dir = 'up'; }
  else { const D = DISTRITOS[dist]; e.jugador.mapa = D.mapa; [e.jugador.x, e.jugador.y, e.jugador.dir] = D.entrada; }
  e.monedas += 10;
  e.necesidades = { salud: 100, hambre: 80, sed: 80, energia: 80 };
  const sig = nombreDistrito(siguienteDistrito(dist));
  nota(e, `Has vuelto ${dist === 12 ? 'al 12' : `al ${dist}`} con vida. +10 monedas del premio. Para seguir hacia ${sig}: ${tipo === 'salvoconducto' ? 'hace falta un salvoconducto del alcalde' : tipo === 'aguja' ? 'la aguja de la vía está atascada' : 'un agente cobra peaje en la verja'}.`);
}
