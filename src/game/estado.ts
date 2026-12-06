// Estado de una partida del capítulo 1. Es JSON plano: se guarda tal cual (local o en cuenta).
import type { ObjetoId, Fase, Stat } from './datos';
import type { Base } from './aspecto';
import type { Aspecto } from '../engine/recolor';

export type Rol =
  | 'madre' | 'hermano' | 'panadero' | 'enfermera' | 'alcalde' | 'agente' | 'capataz' | 'comerciante' | 'mentor'
  | 'vecino' | 'minero' | 'escolta' | 'tendero' | 'maestro' | 'ferroviario' | 'viverista'
  | 'veterinario' | 'pastor' | 'molinero' | 'contable';

export interface Npc {
  id: string;
  nombre: string;
  rol: Rol;
  joven: boolean;
  look: { base: Base; aspecto: Aspecto };
  /** Puntos con nombre por fase (mañana, mediodía, tarde, noche); los resuelve el mapa. */
  rutina: [string, string, string, string];
  /** Papeletas en la urna de la Cosecha (solo jóvenes). */
  papeletas: number;
  presente: boolean;
  /** Casa de la Veta (0 = la tuya). */
  casa: number;
}

export type FamiliaConflicto = 'derrumbe' | 'medicinas' | 'pan' | 'distrito';
export type Desenlace = 'A' | 'B' | 'fallo';

export interface Conflicto {
  familia: FamiliaConflicto;
  /** Fuera del 12: id de la plantilla del distrito (src/game/distritos.ts). */
  plantilla?: string;
  causa: number;               // índice de la variante de causa
  participantes: Record<string, string>; // papel -> id de NPC
  /** Fase absoluta (dia * 4 + fase) a partir de la que empeora y en la que se pierde. */
  empeora: number;
  limite: number;
  pasos: Record<string, boolean>;
  desenlace?: Desenlace;
  resueltoEn?: number;
}

export interface Recado {
  id: 'almuerzo' | 'hierbas' | 'paquete' | 'trampa';
  de: string;        // NPC que lo pide
  para?: string;     // NPC destinatario
  limite: number;    // fase absoluta
  estado: 'pendiente' | 'aceptado' | 'hecho' | 'caducado';
  recompensa: number;
}

export interface Tributo {
  id: string; nombre: string; distrito: number;
  look: { base: Base; aspecto: Aspecto };
  stats: Record<Stat, number>;
  caracter: 'agresivo' | 'cauto' | 'astuto' | 'amable';
  /** Del 12 (compañero) o de otro distrito. */
  npc?: string;
  conocido: boolean;
  aliado: boolean;
}

export interface Edicion {
  companero: string;           // id de NPC del 12 sacado en la Cosecha
  rivales: Tributo[];          // incluye al compañero como tributo
  intentos: number;
  dia: number;
  huecos: number;
  pruebas: { id: string; nota: number }[];
  hablados: string[];
  entrevista?: { respuestas: string[]; favor: number; tono: Record<string, number> };
  exhibicion?: { jurado: number[]; nota: number };
  patrocinadores: string[];
  objeto?: ObjetoId;
  resultado?: 'victoria' | 'derrota';
  bajas: string[];             // ids de tributos caídos en el último intento
  /** Habilidades al entrar en la preparación: se restauran al reintentar. */
  statsBase?: Record<Stat, number>;
}

export type Capitulo = 'd12' | 'distrito' | 'cosecha' | 'prep' | 'entrevista' | 'exhibicion' | 'arena' | 'regreso' | 'completo';

export interface Estado {
  version: 1;
  contenido: string;
  semilla: string;
  jugador: {
    nombre: string; origen: string;
    look: { base: Base; aspecto: Aspecto };
    mapa: string; x: number; y: number; dir: 'up' | 'down' | 'left' | 'right';
  };
  dia: number;
  fase: Fase;
  monedas: number;
  inventario: Partial<Record<ObjetoId, number>>;
  stats: Record<Stat, number>;
  necesidades: { salud: number; hambre: number; sed: number; energia: number };
  reputacion: { vecinos: number; autoridad: number; hob: number };
  vinculos: Record<string, number>;
  npcs: Npc[];
  conflicto: Conflicto;
  recados: Recado[];
  stock: Record<string, Partial<Record<ObjetoId, number>>>;
  flags: Record<string, boolean | number | string>;
  diario: { dia: number; fase: Fase; texto: string }[];
  capitulo: Capitulo;
  edicion?: Edicion;
  obstaculo?: { tipo: 'salvoconducto' | 'aguja' | 'guardia'; resuelto: boolean };
  /** Sello de tiempo de juego en segundos (para el reloj en tiempo real). */
  reloj: number;
  /** Distrito en el que estás (sin definir = 12). */
  distrito?: number;
  /** Resumen de los distritos que ya dejaste atrás. */
  pasado?: { n: number; familia: string; desenlace: string; companero: string; reputacion: Estado['reputacion'] }[];
}

export const faseAbs = (e: Estado) => e.dia * 4 + e.fase;
